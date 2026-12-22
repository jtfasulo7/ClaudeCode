import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import data from '../public/mint/words.json';
import {Stage, type Label, type Shot, type World} from './engine/Stage';
import {clamp, mix, rimmed, rng, smooth, TAU} from './engine/surfaces';
import {Build, circle, copies, glowLine, put, sweep, type V3} from './engine/kit';
import {at, type Word} from './timing';

/** Why water feels freezing after toothpaste. Same diagram style as Voice: a still long lens, magnified cut-aways, hairline
 * lines, small labels. Sets, far apart, one on screen at a time: SINK (glass and toothbrush), TONGUE (the tongue cut open,
 * nerves running up into it), CELL (a patch of nerve-ending membrane with the TRPM8 cold sensors set in it) and AIRWAY.
 * Ice blue = cold, mint green = menthol, red = chili heat. Every moment is read from public/mint/words.json. */
const words: Word[] = data;
const w = (s: string, n = 0) => at(words, s, n);
const T = {
  drink: w('drink'), freezing: w('freezing'), water2: w('water', 1), did: w('did'), your2: w('your', 1), endings: w('endings'), sensors: w('sensors'), trpm8: w('trpm8'), think: w('think'), locks: w('locks'),
  cold: w('cold'), key: w('key'), when: w('when'), open: w('open'), calcium: w('calcium'), nerve: w('nerve', 1), brain: w('brain'), cold3: w('cold', 2), but: w('but'), key2: w('key', 1),
  toothpaste: w('toothpaste'), menthol: w('menthol'), menthol2: w('menthol', 1), lock2: w('lock'), opens: w('opens'), all: w('all'), tingle: w('tingle'), now: w('now'), sip: w('sip'), primed: w('primed'),
  so: w('so'), once: w('once'), louder: w('louder'), breathe: w('breathe'), frozen: w('frozen'), chili: w('chili'), heat: w('heat'), opens2: w('opens', 1), fire: w('fire'),
  and3: w('and', 3), cough: w('cough'), menthol3: w('menthol', 2), airways: w('airways'), colder: w('colder'), more: w('more'), end: words[words.length - 1].e,
};
export const MINT = {total: T.end + 1.4};

const SINK: V3 = [0, 0, 0], TONGUE: V3 = [0, 0, -600], CELL: V3 = [600, 0, 0], AIR: V3 = [-600, 0, 0];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const v3 = (p: V3) => new THREE.Vector3(...p);
const spline = (pts: V3[], n = 120) => new THREE.CatmullRomCurve3(pts.map(v3), false, 'centripetal').getSpacedPoints(n);
const ICE = '#8fe3ff', MINTC = '#5dffb0', HEAT = '#ff5a3c', GOLD = '#ffd27a';
// the sensors across the membrane: the hero at the middle, the rest in rows; the chili (heat) sensor sits apart at +x
const CH: V3[] = [[0, 0, 0], ...Array.from({length: 18}, (_, i) => [((i % 6) - 2.5) * 3.2, 0, (Math.floor(i / 6) - 1) * 3.4 + (i % 2) * 0.6] as V3).filter((p) => Math.hypot(p[0], p[2]) > 1.5)];
const HOT: V3 = [12.5, 0, 0];

const build = (): World => {
  const scene = new THREE.Scene(), sink = new THREE.Group(), tongue = new THREE.Group(), cell = new THREE.Group(), air = new THREE.Group();
  sink.position.set(...SINK); tongue.position.set(...TONGUE); cell.position.set(...CELL); air.position.set(...AIR); scene.add(sink, tongue, cell, air);
  const r = rng(7);

  // ---------- SINK: a person in profile at the bathroom counter, facing +x. They brush, then drink from a glass. ----------
  const HP: V3 = [-4, 15, 0], MOUTH: V3 = [HP[0] + 4.9, HP[1] - 2.0, 0.6], G0: V3 = [5.5, 0, 2]; // head, lips, the glass's place on the counter
  const stone = new Build(2); stone.box(new THREE.MeshPhysicalMaterial({color: '#cfd3d6', roughness: 0.35, clearcoat: 0.5}), 18, 1, 14, [9, -0.5, 0], [0, 0, 0], 0.15); sink.add(stone.done());
  const sil = rimmed({color: '#15181d', roughness: 0.6}, '#3f6fa8', 2.2);
  const headG = new THREE.SphereGeometry(1, 128, 96), hp = headG.attributes.position, q = new THREE.Vector3();
  for (let i = 0; i < hp.count; i++) { // the same profile as the voice reel: brow, nose, lips, chin
    q.fromBufferAttribute(hp, i); const low = smooth(0.1, -0.7, q.y), side = q.z * q.z;
    let x = q.x * 4.3 + low * Math.max(0, q.x) * 0.6 - low * Math.max(0, -q.x) * 1.6; const y = q.y * 5.4 + 0.6, z = q.z * 3.9 * mix(1, 0.8, low);
    x += 0.95 * Math.exp(-((q.y + 0.12) ** 2) / 0.012 - side / 0.008) * smooth(0.6, 0.95, q.x) + 0.35 * Math.exp(-((q.y - 0.28) ** 2) / 0.01 - side / 0.06) * smooth(0.5, 0.9, q.x) + 0.3 * Math.exp(-((q.y + 0.47) ** 2) / 0.004 - side / 0.03) * smooth(0.6, 0.95, q.x) + 0.35 * Math.exp(-((q.y + 0.78) ** 2) / 0.01 - side / 0.05) * smooth(0.4, 0.9, q.x);
    hp.setXYZ(i, x, y, z);
  }
  headG.computeVertexNormals();
  const person = new THREE.Group(), body = new Build(2); body.cyl(sil, 1.9, 4.5, [-0.3, -6.4, 0], 'y', 40, 2.3); body.box(sil, 8.5, 9, 14, [-0.8, -12.5, 0], [0, 0, 0.12], 3);
  person.add(new THREE.Mesh(headG, sil), body.done()); person.position.set(...HP); sink.add(person);
  // the hand: a fist on a forearm that runs back to the elbow
  const skinSil = rimmed({color: '#1b1f25', roughness: 0.55}, '#5a86c0', 2.0);
  const fistB = new Build(2); fistB.box(skinSil, 1.7, 2.1, 1.7, [0, 0, 0], [0, 0, 0], 0.7); fistB.cyl(skinSil, 0.45, 1.3, [-0.2, 1.1, 0.55], 'y', 16); const fist = fistB.done(); sink.add(fist);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 1, 24), skinSil); sink.add(arm);
  const SHOULDER: V3 = [HP[0] + 1.2, HP[1] - 9.2, 2.6], upper = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.15, 1, 24), skinSil); sink.add(upper);
  const bone = (m: THREE.Mesh, a0: V3, b0: V3) => { const a = v3(a0), b = v3(b0), d = b.clone().sub(a); m.position.copy(a.add(b).multiplyScalar(0.5)); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
  const reach = (p: V3) => { fist.position.set(...p); const e: V3 = [mix(SHOULDER[0], p[0], 0.55) + 0.8, Math.min(SHOULDER[1], p[1]) - 3.2, 3]; bone(upper, SHOULDER, e); bone(arm, e, p); }; // shoulder, elbow below, fist
  // the toothbrush, held level: bristle head at the lips, handle out to the fist
  const brushM = new THREE.MeshPhysicalMaterial({color: '#e8eef2', roughness: 0.3, clearcoat: 0.6}), brush = new THREE.Group(), bb = new Build(2);
  bb.box(brushM, 5, 0.42, 0.65, [-2.4, 0, 0], [0, 0, 0], 0.2); bb.box(new THREE.MeshPhysicalMaterial({color: '#4fb39a', roughness: 0.6}), 1.8, 0.52, 0.75, [-0.6, 0, 0], [0, 0, 0], 0.24); brush.add(bb.done());
  const BN = 60, bristles = copies(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 5).translate(0, 0.3, 0), new THREE.MeshStandardMaterial({color: '#f6f8fa', roughness: 0.5}), BN, false); brush.add(bristles);
  for (let i = 0; i < BN; i++) put(bristles, i, -4.7 + (i % 12) * 0.1, 0.2, -0.25 + Math.floor(i / 12) * 0.12);
  sink.add(brush);
  const FN = 34, foam = copies(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.4, emissive: '#5dffb0', emissiveIntensity: 0.15}), FN, false); sink.add(foam);
  // the glass of tap water
  const glassM = rimmed({color: '#cfe6f2', roughness: 0.05, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false} as any, '#e8f6ff', 1.6);
  const cup = new THREE.Group(), glass = new THREE.Mesh(new THREE.LatheGeometry([[2.0, 0], [2.2, 0.08], [2.25, 0.5], [2.6, 8], [2.68, 8], [2.32, 0.5], [2.2, 0.35], [0, 0.35]].map(([x, y]) => new THREE.Vector2(x, y)), 64), glassM);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(2.48, 2.25, 5.6, 64), new THREE.MeshPhysicalMaterial({color: '#7fc4ea', roughness: 0.05, clearcoat: 1, emissive: '#0d3550', emissiveIntensity: 0.6})); water.position.y = 3.2;
  glass.renderOrder = 5; cup.add(water, glass); cup.scale.setScalar(0.55); sink.add(cup);
  // frost: crystal lines bursting out from the lips on "freezing"
  const frost = Array.from({length: 22}, (_, i) => {
    let ang = -1.4 + (i / 21) * 2.8, x = MOUTH[0] + 0.6, y = MOUTH[1]; const pts: V3[] = [[x, y, 2.2]];
    for (let j = 0; j < 8; j++) { const st = 0.16 + j * 0.03; x += Math.cos(ang) * st; y += Math.sin(ang) * st; ang += (r() - 0.5) * 0.5; pts.push([x, y, 2.2]); }
    const g = glowLine(pts, ICE, 1.8); sink.add(g.line); return {g, d: r() * 0.4};
  });

  // ---------- TONGUE: cut open. Papillae on top, nerve fibres climbing up into them ----------
  const flesh = new THREE.MeshPhysicalMaterial({color: '#c76a6a', roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color('#ffb0a8'), emissive: '#2a0606', emissiveIntensity: 0.6});
  const slabG = new THREE.BoxGeometry(30, 10, 6, 120, 30, 1), sp = slabG.attributes.position;
  for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i); if (y > 4.9) sp.setY(i, 5 + 0.25 * Math.sin(x * 1.7) + 0.15 * Math.sin(x * 3.1 + 1)); }
  slabG.computeVertexNormals(); const slab = new THREE.Mesh(slabG, flesh); slab.position.y = -5; tongue.add(slab);
  const PP = 70, pap = copies(new THREE.ConeGeometry(0.42, 1.3, 14).translate(0, 0.6, 0), flesh, PP, false); tongue.add(pap);
  const papX = Array.from({length: PP}, (_, i) => -14.5 + (i / (PP - 1)) * 29 + (r() - 0.5) * 0.25);
  papX.forEach((x, i) => put(pap, i, x, 0.15 * Math.sin(x * 1.7) - 0.1, (r() - 0.5) * 4, [1, 0.7 + r() * 0.6, 1], 0, 0, (r() - 0.5) * 0.3));
  const cutFace = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), new THREE.MeshStandardMaterial({color: '#a84c50', roughness: 0.8})); cutFace.position.set(0, -5, 3.01); tongue.add(cutFace);
  const NF = 16, fibres = Array.from({length: NF}, (_, i) => { const x = papX[4 + i * 4], base: V3 = [mix(-3, 3, i / (NF - 1)) * 1.5, -10, 3.1]; const g = glowLine(spline([base, [mix(base[0], x, 0.4), -6, 3.1], [mix(base[0], x, 0.85), -2.2, 3.1], [x, -0.2, 3.1]], 60), GOLD, 1.8); tongue.add(g.line); return {g, x}; });
  const tipDots = copies(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({color: ICE}), NF * 6, false); tongue.add(tipDots);
  fibres.forEach((f, i) => { for (let j = 0; j < 6; j++) { const a = (j / 6) * TAU; put(tipDots, i * 6 + j, f.x + Math.cos(a) * 0.22, -0.25 + Math.sin(a) * 0.22, 3.15); } });

  // ---------- CELL: a patch of nerve-ending membrane, magnified until single sensors show ----------
  const headM = new THREE.MeshPhysicalMaterial({color: '#f2c28c', roughness: 0.35, clearcoat: 0.4}), coreM = new THREE.MeshStandardMaterial({color: '#6e4a36', roughness: 0.9});
  const core = new THREE.Mesh(new THREE.BoxGeometry(46, 1.1, 18), coreM); cell.add(core);
  const LN = 7000, heads = copies(new THREE.SphereGeometry(0.15, 10, 8), headM, LN, false); cell.add(heads);
  for (let i = 0, n = 0; n < LN && i < 7400; i++) {
    const row = Math.floor(i / 140), x = -23 + (i % 140) * 0.33 + (row % 2) * 0.165, z = -8.6 + row * 0.29; // packed like a real bilayer's heads
    if ([...CH, HOT].some((c) => Math.hypot(x - c[0], z - c[2]) < 0.95)) { put(heads, n++, 0, -50, 0, 0); continue; }
    put(heads, n++, x, 0.62 + (r() - 0.5) * 0.06, z, 0.95 + r() * 0.15);
  }
  // each sensor: four subunits round a pore. They lean apart to open it.
  const chanM = (c: string, e: string) => new THREE.MeshPhysicalMaterial({color: c, roughness: 0.3, clearcoat: 0.5, emissive: e, emissiveIntensity: 0});
  const sub = new THREE.CapsuleGeometry(0.34, 1.6, 8, 18);
  const sensors = [...CH, HOT].map((p, i) => {
    const hot = i === CH.length, m = chanM(hot ? '#d9583e' : '#3f8fb8', hot ? '#ff3a1a' : '#58d8ff'), g = new THREE.Group(), parts: THREE.Mesh[] = [];
    for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(sub, m); g.add(s); parts.push(s); }
    g.position.set(...p); cell.add(g); return {g, parts, m, hot, open: 0};
  });
  const setOpen = (s: (typeof sensors)[number], k: number) => { s.open = k; s.parts.forEach((p, j) => { const a = (j / 4) * TAU + Math.PI / 4, rr = mix(0.4, 0.95, k); p.position.set(Math.cos(a) * rr, 0.1, Math.sin(a) * rr); p.rotation.set(Math.sin(a) * 0.35 * k, 0, -Math.cos(a) * 0.35 * k); }); s.m.emissiveIntensity = 0.15 + 0.9 * k; };
  // the cold key: a little ice crystal. The menthol key: a ring of six carbons with its side groups. The chili key: a long chain.
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshPhysicalMaterial({color: '#dff6ff', roughness: 0.05, transmission: 0.6, thickness: 0.5, emissive: ICE, emissiveIntensity: 0.6})); cell.add(crystal);
  const molecule = (color: string, chain: boolean) => {
    const b = new Build(2), m = new THREE.MeshPhysicalMaterial({color, roughness: 0.25, clearcoat: 0.8, emissive: color, emissiveIntensity: 0.25}), white = new THREE.MeshPhysicalMaterial({color: '#f4f4f4', roughness: 0.3});
    const pts: V3[] = chain ? Array.from({length: 8}, (_, i) => [i * 0.32 - 1.1, 0.12 * (i % 2), 0] as V3) : Array.from({length: 6}, (_, i) => [Math.cos((i / 6) * TAU) * 0.45, 0, Math.sin((i / 6) * TAU) * 0.45] as V3);
    pts.forEach((p, i) => { b.add(m, new THREE.SphereGeometry(0.16, 16, 12), p); const q = pts[(i + 1) % pts.length]; if (chain && i === pts.length - 1) return; const mid: V3 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], d = v3(q).sub(v3(p)), len = d.length(); b.add(white, new THREE.CylinderGeometry(0.05, 0.05, len, 8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())), mid); });
    if (!chain) { b.add(new THREE.MeshPhysicalMaterial({color: '#ff6b6b', roughness: 0.3}), new THREE.SphereGeometry(0.19, 16, 12), [0.85, 0.1, 0]); b.add(m, new THREE.SphereGeometry(0.16, 16, 12), [-0.8, 0.2, 0.4]); b.add(m, new THREE.SphereGeometry(0.16, 16, 12), [-0.3, 0.1, -0.85]); }
    const g = b.done(); cell.add(g); return g;
  };
  const menthols = CH.map(() => molecule(MINTC, false)), chili = molecule(HEAT, true);
  // calcium pouring through the open pores, a pulse running down each sensor's nerve to the bundle below
  const CA = 80, calcium = copies(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({color: '#fff2b0'}), CA * 3, false); cell.add(calcium);
  const nerves = [...CH, HOT].map((p, i) => glowLine(spline([add(p, [0, -0.7, 0]), add(p, [0, -2.5, 0.4]), [p[0] * 0.6, -5, -2], [p[0] * 0.2, -9, -6]], 60), i === CH.length ? HEAT : GOLD, i === 0 ? 2.6 : 1.6));
  nerves.forEach((n) => cell.add(n.line));
  const pulseDots = copies(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({color: '#ffffff'}), CH.length + 1, false); cell.add(pulseDots);
  const nervePts = [...CH, HOT].map((p) => spline([add(p, [0, -0.7, 0]), add(p, [0, -2.5, 0.4]), [p[0] * 0.6, -5, -2], [p[0] * 0.2, -9, -6]], 60));
  // water rolling over the sensors on the sip, and the breath after it
  const waveFronts = Array.from({length: 8}, (_, i) => { const g = glowLine(Array.from({length: 41}, (_, j) => [0, 0.25 * Math.sin(j * 0.7 + i), mix(-9, 9, j / 40)] as V3), ICE, 2.6); cell.add(g.line); return g; });
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(14, 1.6, 18), new THREE.MeshPhysicalMaterial({color: '#bfe7ff', roughness: 0.05, transparent: true, opacity: 0.3, depthWrite: false})); cell.add(sheet);
  const breath = Array.from({length: 14}, (_, i) => { const z = mix(-8, 8, i / 13), g = glowLine(Array.from({length: 61}, (_, j) => [mix(-24, 24, j / 60), 1.6 + 0.5 * Math.sin(j * 0.25 + i), z + 0.6 * Math.sin(j * 0.18 + i * 2)] as V3), '#d8f4ff', 1.4); cell.add(g.line); return g; });
  // the brain's signal: a meter of segments beside the patch, lit by how many sensors fire
  const MS = 24, meter = copies(new THREE.BoxGeometry(0.9, 0.32, 0.9), new THREE.MeshStandardMaterial({color: '#111418', emissive: '#ffffff', emissiveIntensity: 1}), MS, false); cell.add(meter);
  const meterM = meter.material as THREE.MeshStandardMaterial;

  // ---------- AIRWAY: the throat, cut open lengthways, air streaming through ----------
  const wallM = new THREE.MeshPhysicalMaterial({color: '#c9757a', roughness: 0.5, sheen: 0.6, sheenColor: new THREE.Color('#ffc0b8'), emissive: '#200505', emissiveIntensity: 0.5});
  for (const sy of [-1, 1]) { const b = new Build(2); b.box(wallM, 34, 2.2, 8, [0, sy * 4.1, -1], [0, 0, 0], 0.8); for (let i = 0; i < 16; i++) b.cyl(wallM, 0.55, 8.4, [-15 + i * 2, sy * 3.0, -1], 'z', 18); air.add(b.done()); }
  const flowA = Array.from({length: 12}, (_, i) => { const y = mix(-2.2, 2.2, i / 11), g = glowLine(Array.from({length: 81}, (_, j) => [mix(-17, 17, j / 80), y + 0.15 * Math.sin(j * 0.3 + i), 1] as V3), '#d8f4ff', 1.6); air.add(g.line); return g; });
  const gauge = glowLine([[0, -2.4, 3.2], [0, 2.4, 3.2]], '#ffffff', 2.2), tickA = glowLine([[-0.5, -2.4, 3.2], [0.5, -2.4, 3.2]], '#ffffff', 2.2), tickB = glowLine([[-0.5, 2.4, 3.2], [0.5, 2.4, 3.2]], '#ffffff', 2.2);
  const ghost = [-1, 1].map((sy) => glowLine([[-16, sy * 3.6, 3.0], [16, sy * 3.6, 3.0]], ICE, 1.6)); [gauge, tickA, tickB, ...ghost].forEach((g) => air.add(g.line));

  // ---------- shots ----------
  const look = (from: V3, to: V3, fov: number): Shot => {
    const d = [from[0] - to[0], from[1] - to[1], from[2] - to[2]], D = Math.hypot(...d);
    return {at: to, dist: D, az: (Math.atan2(d[0], d[2]) * 180) / Math.PI, el: (Math.asin(d[1] / D) * 180) / Math.PI, fov, fog: '#0e1013', haze: 0.02, env: 0.8, key: 0.9};
  };
  let labels: Label[] = [];
  const lerp = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

  const update = (t: number): Shot => {
    const k = (a: number, b: number) => smooth(a, b, t), L: Label[] = []; labels = L;
    const lab = (text: string, p: V3, dx: number, dy: number, a: number, b = 1e9, extra: Partial<Label> = {}) => { const o = k(a, a + 0.35) * (1 - k(b - 0.2, b)); if (o > 0) L.push({text, at: p, dx, dy, k: o, ...extra}); };
    const note = () => L.push({text: 'MAGNIFIED ILLUSTRATION', screen: [0.08, 0.62], dx: 1, k: 0.45});
    const set = t < T.did ? 'sink' : t < T.think ? 'tongue' : t < T.cough - 0.2 ? 'cell' : 'air';
    sink.visible = set === 'sink'; tongue.visible = set === 'tongue'; cell.visible = set === 'cell'; air.visible = set === 'air';
    const c3 = (p: V3) => add(CELL, p), t3 = (p: V3) => add(TONGUE, p), a3 = (p: V3) => add(AIR, p);

    // sink: frost grows over the glass on "freezing"
    // sink: brushing (the fist works the brush back and forth), then the glass comes up to the lips and tips
    const brushing = t < T.drink - 0.15, lift = k(T.drink - 0.1, T.drink + 0.9), tip = k(T.drink + 0.7, T.freezing - 0.2), down = t > T.water2 - 0.1;
    brush.visible = brushing; foam.visible = t < T.drink + 0.4;
    if (brushing) { const sw = 0.45 * Math.sin(t * 15); brush.position.set(MOUTH[0] + 4.3 + sw, MOUTH[1] - 0.1, 1.0); reach([MOUTH[0] + 4.6 + sw, MOUTH[1] - 0.3, 1.4]); }
    const lip: V3 = [MOUTH[0] + 1.9, MOUTH[1] - 2.2, 1.0], gp = down ? G0 : lerp(G0, lip, lift); // it starts on the counter and goes back there
    cup.position.set(...gp); cup.rotation.set(0, 0, down ? 0 : 0.95 * tip); if (!brushing) reach(down ? [MOUTH[0] + 6, MOUTH[1] - 12, 3] : [gp[0] + 1.3, gp[1] + 1.1, gp[2] + 1.3]);
    fist.visible = arm.visible = upper.visible = !down;
    for (let i = 0; i < FN; i++) put(foam, i, MOUTH[0] + 0.5 + Math.cos(i * 2.1) * 0.5, MOUTH[1] - 0.2 + Math.sin(i * 1.3) * 0.45 + 0.05 * Math.sin(t * 20 + i), 0.9 + Math.sin(i * 3.7) * 0.6, (0.6 + 0.5 * ((i * 0.37) % 1)) * (1 - k(T.drink, T.drink + 0.4)));
    const shiver = k(T.freezing - 0.1, T.freezing + 0.1) * (1 - k(T.water2 - 0.6, T.water2)); person.position.set(HP[0] + 0.07 * shiver * Math.sin(t * 70), HP[1], HP[2]);
    frost.forEach((f) => f.g.show(0.95 * k(T.freezing - 0.15, T.freezing + 0.2) * (1 - k(T.water2 - 0.3, T.water2)), clamp((t - T.freezing + 0.1 - f.d) * 2.2)));
    // tongue: the fibres draw on, their endings glow
    fibres.forEach((f, i) => f.g.show(0.85, clamp((t - T.your2 + 0.1) * 0.9 - i * 0.03)));

    // which keys sit in which locks, and how open each sensor is
    const coldIn = k(T.when, T.open), mentholIn = k(T.menthol2, T.lock2 + 0.3);
    const sip = t > T.sip - 0.2 && t < T.breathe, breathing = t > T.breathe && t < T.chili;
    const sipK = k(T.once - 0.9, T.once), fireAll = sip ? sipK : breathing ? 0.8 : 0;
    sensors.forEach((s, i) => {
      let o = 0;
      if (s.hot) o = k(T.opens2, T.opens2 + 0.4) * (t < T.cough ? 1 : 0);
      else if (i === 0) o = t < T.but ? coldIn : t < T.menthol2 ? 1 - k(T.but, T.but + 0.6) : Math.max(mentholIn, 0.55 + 0.45 * fireAll);
      else o = t > T.now ? mix(0.45, 1, fireAll) * k(T.now, T.primed) : 0;
      setOpen(s, o); s.m.emissiveIntensity = 0.15 + 0.6 * o + (i > 0 || t > T.sip ? 1.2 * fireAll : 0);
    });
    // the cold crystal drifts down into the hero lock, melts away by "but"
    const cIn = k(T.cold - 0.3, T.when + 0.8); crystal.visible = t > T.cold - 0.4 && t < T.but + 0.3; crystal.position.set(mix(-3, 0, cIn), mix(4, 1.1, cIn), mix(2, 0, cIn)); crystal.rotation.set(t * 0.8, t * 1.1, 0); crystal.scale.setScalar(1 - k(T.cold3, T.but + 0.3) * 0.9);
    // menthol: one docks in the hero lock, then by "already open" one sits in every lock
    menthols.forEach((m, i) => { const p = CH[i], come = i === 0 ? k(T.menthol2 - 0.3, T.lock2 + 0.2) : k(T.now + (i % 5) * 0.12, T.primed - 0.2); m.visible = t > T.menthol - 0.2 && come > 0.001 && t < T.cough; m.position.set(p[0] + mix(4, 0, come), mix(4.5, 1.2, come), p[2] + mix(-2, 0, come)); m.rotation.set(0.3, t * 0.6 + i, 0.2); m.scale.setScalar(i === 0 && t < T.toothpaste ? 0 : 1); });
    const cIn2 = k(T.heat, T.opens2 + 0.2); chili.visible = t > T.chili && t < T.cough; chili.position.set(HOT[0] + mix(3, 0, cIn2), mix(4, 1.2, cIn2), HOT[2]); chili.rotation.set(0, 0.4 + t * 0.3, 0.2);
    // calcium: through the hero pore when it's open, through every pore on the sip, through the hot one for chili
    for (let j = 0; j < CA * 3; j++) {
      const lane = j % 3, src = lane === 0 ? CH[0] : lane === 1 ? CH[1 + (j % (CH.length - 1))] : HOT, s = lane === 0 ? sensors[0] : lane === 1 ? sensors[1 + (j % (CH.length - 1))] : sensors[CH.length];
      const life = (t * 0.7 + (j * 0.618) % 1) % 1, on = s.open > 0.5 && (lane !== 1 || fireAll > 0.3), y = mix(3.2, -2.4, life), squeeze = 1 - smooth(1.5, 0, Math.abs(y)) * 0.85;
      const rad = (0.4 + ((j * 0.37) % 1) * 1.6) * squeeze; put(calcium, j, src[0] + Math.cos(j * 2.4) * rad, y + Math.sin(j * 7.1) * 0.4, src[2] + Math.sin(j * 2.4) * rad, on ? 1 : 0);
    }
    (calcium.material as THREE.MeshBasicMaterial).color.set(t > T.chili ? '#ffb08a' : '#fff2b0');
    // nerve pulses
    nerves.forEach((n, i) => { const s = sensors[i], live = s.open > 0.5 && (i === 0 || s.hot || fireAll > 0.3); n.show(i === 0 || s.hot ? 0.6 + 0.4 * (live ? 1 : 0) : fireAll * 0.9, 1); const P = nervePts[i][Math.floor((((t * 1.4 + i * 0.13) % 1) + 1) % 1 * 60)]; put(pulseDots, i, P.x, P.y, P.z, live ? (i === 0 ? 1.3 : 1) : 0); });
    // the sip: a sheet of water rolling across; the breath: pale air streams
    const roll = k(T.sip - 0.1, T.once + 0.3); sheet.visible = sip; sheet.position.set(mix(-30, 6, roll), 1.6, 0); waveFronts.forEach((g, i) => { g.line.position.set(sheet.position.x + 7 - i * 0.5, 2.4, 0); g.show(sip ? 0.9 - i * 0.1 : 0); });
    breath.forEach((g, i) => { g.show(breathing ? 0.7 : 0, k(T.breathe + i * 0.03, T.frozen)); g.line.position.x = Math.sin(t * 2 + i) * 0.3; });
    // signal meter: how loud the brain hears "cold"
    const lit = t < T.but ? (sensors[0].open > 0.5 ? 4 : 0) : t < T.now ? (sensors[0].open > 0.5 ? 4 : 0) : t < T.chili ? mix(4, MS, fireAll) : 0;
    for (let i = 0; i < MS; i++) put(meter, i, 0, i * 0.42, 0, i < lit ? 1 : 0.92);
    meter.position.set(t < T.sip - 0.2 ? 4.2 : 14.5, 1.2, t < T.sip - 0.2 ? -2 : -3); meterM.emissive.set(t > T.chili ? HEAT : ICE); meter.visible = t > T.brain - 0.3 && t < T.chili;
    // airway: air flows, the gauge says same width, the cold outline says what it feels like
    const airCold = k(T.colder - 0.2, T.colder + 0.5);
    flowA.forEach((g, i) => { g.show(0.75, 1); g.line.position.x = ((t * 3 + i * 1.7) % 4) - 2; (g.m.color as THREE.Color).set(airCold > 0.5 ? ICE : '#d8f4ff'); });
    [gauge, tickA, tickB].forEach((g) => g.show(k(T.menthol3, T.airways))); ghost.forEach((g, i) => { g.show(k(T.more - 0.5, T.more + 0.2)); g.line.position.y = (i ? 1 : -1) * mix(-1.2, 0, k(T.more - 0.5, T.more + 0.4)); });

    // ---------- camera and labels, phrase by phrase ----------
    if (set === 'sink') {
      if (t < T.freezing - 0.1) return look([HP[0] + 3.4 + 0.4 * k(0, T.freezing), HP[1] - 2, 60], [HP[0] + 3.6, HP[1] - 3.2, 0], 26);
      if (t < T.water2) return look([MOUTH[0] - 0.5, MOUTH[1] + 0.5, 36 - 2 * k(T.freezing, T.water2)], [MOUTH[0] - 0.8, MOUTH[1] - 1.5, 0], 24);
      lab('SAME TAP WATER', [G0[0] - 1.45, G0[1] + 2.4, G0[2]], -70, 0, T.water2 + 0.1, 1e9, {color: ICE}); // drawn under the glass, clear of the captions
      return look([G0[0] - 0.7, G0[1] + 6, G0[2] + 30 - 1.5 * k(T.water2, T.did)], [G0[0] - 1.0, G0[1] + 3.6, G0[2]], 24); // glass low and right: the white glass stays clear of the white captions, the label has room on the left
    }
    if (set === 'tongue') {
      note(); lab('TONGUE', t3([-9, -0.4, 3.1]), -60, -110, T.your2); lab('NERVE ENDINGS', t3([fibres[8].x, -0.3, 3.1]), 120, -110, T.endings); lab('TRPM8 SENSORS', t3([fibres[8].x + 0.25, -0.25, 3.15]), 150, 60, T.trpm8 - 0.3, 1e9, {color: ICE});
      if (t < T.sensors) return look(t3([0, 0, 44]), t3([0, -4.2, 0]), 22);
      return look(t3([fibres[8].x + 0.3, 0.2, 16]), t3([fibres[8].x, -0.8, 3]), 18);
    }
    if (set === 'cell') {
      note();
      if (t < T.cold) { lab('MEMBRANE', c3([-4, 0.7, 2]), -120, -60, T.think); lab('LOCK', c3([0, 1.2, 0]), 120, -110, T.locks); return look(c3([0, 8, 13]), c3([0, 0, 0]), 22); }
      if (t < T.calcium) { lab('COLD', c3([crystal.position.x, crystal.position.y + 0.4, crystal.position.z]), -130, -80, T.cold, 1e9, {color: ICE}); lab('OPEN', c3([0.6, 1.2, 0]), 140, 60, T.open + 0.1); return look(c3([1, 5.5, 9]), c3([0, 0.6, 0]), 20); }
      if (t < T.but) { lab('CALCIUM', c3([1, 1.6, 0.5]), 140, -60, T.calcium); lab('TO THE BRAIN', c3([0, -4, -1.5]), -140, 70, T.nerve); lab('COLD', c3([4.2, 11.4, -2]), 0, -40, T.cold3, 1e9, {big: true, color: ICE}); return look(c3([3, 3.5, 16]), c3([1.6, 0.8, -0.8]), 26); }
      if (t < T.menthol2) { lab('MENTHOL', c3([menthols[0].position.x, menthols[0].position.y + 0.5, menthols[0].position.z]), 130, -80, T.menthol, 1e9, {color: MINTC}); return look(c3([-1, 6, 11]), c3([1.5, 1.5, 0]), 22); }
      if (t < T.now) { lab('SAME LOCK', c3([0.4, 1.3, 0]), 140, -70, T.lock2); lab('NO COLD', c3([-1.5, 1, 0.8]), -140, -40, T.all - 0.2, 1e9, {color: '#a9b2bd'}); lab('TINGLE', c3([0, 2.2, 0]), 0, -120, T.tingle, 1e9, {big: true, color: MINTC}); return look(c3([0.5, 5, 9.5]), c3([0, 0.7, 0]), 20); }
      if (t < T.so) { lab('PRIMED', c3([0, 2, 0]), 0, -160, T.primed, 1e9, {big: true, color: MINTC}); return look(c3([0, 16, 26]), c3([0, 0, 0]), 30); }
      if (t < T.breathe) { lab('TAP WATER', c3([sheet.position.x + 7, 2.6, 6]), -100, -80, T.so + 0.2, 1e9, {color: ICE}); lab('SIGNAL', c3([14.5, 11.5, -3]), 0, -40, T.louder - 0.3, 1e9, {color: ICE}); return look(c3([4, 14, 30]), c3([3.5, 2, -1]), 30); }
      if (t < T.chili) { lab('AIR', c3([-4, 2.4, 5]), -100, -80, T.breathe + 0.3, 1e9, {color: ICE}); return look(c3([2, 13, 27]), c3([2, 1, 0]), 30); }
      lab('HEAT SENSOR', c3([HOT[0] - 0.6, 1.2, 0]), -150, -60, T.heat - 0.3, 1e9, {color: HEAT}); lab('CAPSAICIN', c3([chili.position.x, chili.position.y + 0.4, 0]), 120, -90, T.chili + 0.4, 1e9, {color: HEAT}); lab('NO FIRE', c3([HOT[0], 2.4, 0]), 0, -150, T.fire - 0.1, 1e9, {big: true, color: HEAT});
      return look(c3([HOT[0] + 1, 6, 11]), c3([HOT[0], 0.6, 0]), 22);
    }
    note(); lab('AIRWAY', a3([-10, 3.4, 3]), -60, -90, T.cough); lab('SAME WIDTH', a3([0.5, 0, 3.2]), 140, 0, T.airways - 0.2); lab('FEELS WIDER', a3([8, 3.6, 3]), 80, -90, T.more - 0.3, 1e9, {color: ICE});
    return look(lerp(a3([0, 0, 52]), a3([1, 0.4, 46]), k(T.cough, MINT.total)), a3([0, 0, 0]), 24);
  };
  return {scene, update, labels: () => labels, look: true};
};

export const Mint: React.FC<{blur: number}> = ({blur}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig();
  return <AbsoluteFill style={{background: '#000'}}><Stage t={frame / fps} fps={fps} width={width} height={height} build={build} blur={blur} /></AbsoluteFill>;
};
