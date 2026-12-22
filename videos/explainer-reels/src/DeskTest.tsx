import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {curve, Stage, type Shot, type World} from './engine/Stage';
import {circle, copies, put, soft, sweep, type V3} from './engine/kit';
import {clamp, fbm, M, rng, smooth, surf, TAU} from './engine/surfaces';

/** Look test: a sunlit desk with one detailed hero that opens up. 1 unit = 10 cm. */
export const DESK_TEST = 6;
const TEAL = '#1f7f78', CREAM = '#ddd0b2';
const plastic = (color: string, p: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({color, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.18, ...p});
const canvas = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const tiled = (m: THREE.MeshPhysicalMaterial, x: number, y: number, color = '#ffffff') => { const n = m.clone(); n.color.set(color); for (const k of ['map', 'normalMap', 'roughnessMap'] as const) if (n[k]) { n[k] = n[k]!.clone(); n[k]!.repeat.set(x, y); n[k]!.needsUpdate = true; } return n; };

const build = (): World => {
  const scene = new THREE.Scene(), hero = new THREE.Group(), R = rng(7);
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], to: THREE.Object3D = scene) => { const o = new THREE.Mesh(g, m); o.position.set(...at); o.rotation.set(...rot); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const box = (w: number, h: number, d: number, r = 0.04) => new RoundedBoxGeometry(w, h, d, 4, r);
  const lathe = (p: [number, number][], n = 64) => soft(new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(...q)), n), 0.5);
  const cyl = (r: number, h: number, n = 48, r2 = r) => { const b = Math.min(0.015, h / 4); return lathe([[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [r2, h / 2 - b], [r2 - b, h / 2], [0, h / 2]], n); };

  // ---------- the room ----------
  const plaster = new THREE.MeshPhysicalMaterial({...surf(1024, 3, (u, v, o) => { const a = fbm(u, v, 5, 5), b = fbm(u, v, 40, 3, 5), k = 0.9 + 0.08 * a; o[0] = 0.93 * k; o[1] = 0.86 * k; o[2] = 0.74 * k; o[3] = a * 1.4 + b * 0.35; o[4] = 0.9; })});
  mesh(new THREE.PlaneGeometry(40, 24), plaster, [0, 8, -6.4]);
  const dark = tiled(M.wood(), 1, 1, '#a87c55');
  for (let i = 0; i < 5; i++) { const m = tiled(M.wood(), 1.6, 0.35, ['#d8b58c', '#dfbe96', '#d2ad83', '#dbb98f', '#d5b188'][i]); m.map!.offset.set(R(), R()); m.normalMap!.offset.copy(m.map!.offset); m.roughnessMap!.offset.copy(m.map!.offset); m.roughness = 0.75; m.clearcoat = 0.25; m.clearcoatRoughness = 0.35; mesh(box(26, 0.5, 2.36, 0.03), m, [0, -0.25, -5.1 + i * 2.38]); }
  // shelf, books, frame
  mesh(box(9, 0.28, 1.9), dark, [1.6, 4.3, -5.4]); for (const x of [-1.8, 5]) mesh(box(0.25, 0.8, 1.4), dark, [x, 3.8, -5.6]);
  let bx = -0.7; for (let i = 0; i < 15; i++) { const w = 0.22 + R() * 0.3, h = 1.7 + R() * 0.8, c = ['#a63d2f', '#2f5d73', '#d9b45b', '#5d7a4a', '#e6dcc3', '#7a3b4e', '#d47a3a'][Math.floor(R() * 7)]; const b = mesh(box(w, h, 1.3, 0.03), plastic(c, {roughness: 0.75, clearcoat: 0}), [bx + w / 2, 4.44 + h / 2, -5.4], [0, 0, i === 9 ? -0.13 : 0]); for (const y of [0.32, 0.4]) mesh(new THREE.BoxGeometry(w * 1.01, 0.03, 0.02), M.brass(), [0, h * y, 0.655], [0, 0, 0], b); bx += w + 0.02 + (i === 9 ? 0.24 : 0); }
  mesh(lathe([[0, 0], [0.42, 0], [0.55, 0.9], [0.62, 0.92], [0.62, 1.02], [0.5, 1.02], [0.48, 0.85], [0, 0.85]]), plastic('#c8643c', {roughness: 0.85, clearcoat: 0}), [-1.9, 4.44, -5.3]);
  // a plant: arched leaves
  const leafShape = new THREE.PlaneGeometry(0.5, 1.8, 6, 16); { const p = leafShape.attributes.position; for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + 0.9) / 1.8, x = p.getX(i) * Math.sin(Math.min(1, v * 1.04 + 0.03) * Math.PI) ** 0.75; p.setXYZ(i, x, v * 1.8 * (1 - 0.18 * v * v), v * v * 0.95 - Math.abs(x) * 0.35); } leafShape.computeVertexNormals(); }
  const leafMat = new THREE.MeshPhysicalMaterial({color: '#6f9a63', roughness: 0.5, side: THREE.DoubleSide, sheen: 0.3}), plant = (at: V3, n: number, s: number) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const l = new THREE.Mesh(leafShape, leafMat); l.castShadow = l.receiveShadow = true; l.rotation.set(-0.15 + 0.75 * (i / n), 0, 0); const q = new THREE.Group(); q.rotation.y = i * 2.4; q.add(l); l.scale.setScalar(0.7 + 0.5 * R()); g.add(q); } g.position.set(...at); g.scale.setScalar(s); scene.add(g); return g; };
  const leaves = [plant([-1.9, 5.3, -5.3], 20, 0.8), plant([-4.1, 1.35, -3.9], 24, 1.4)];
  mesh(lathe([[0, 0], [0.62, 0], [0.66, 0.05], [0.82, 1.3], [0.92, 1.32], [0.92, 1.5], [0.8, 1.5], [0.76, 1.3], [0, 1.3]]), plastic('#e9dcc4', {roughness: 0.6}), [-4.1, 0, -3.9]);
  // mug, notebook, pencil
  const mug = new THREE.Group(); mesh(lathe([[0, 0], [0.36, 0], [0.42, 0.05], [0.43, 0.95], [0.41, 0.98], [0.385, 0.95], [0.38, 0.12], [0, 0.1]]), plastic('#e2a13b', {roughness: 0.25}), [0, 0, 0], [0, 0, 0], mug); mesh(new THREE.TorusGeometry(0.25, 0.055, 16, 32, Math.PI * 1.1), plastic('#e2a13b', {roughness: 0.25}), [0.42, 0.5, 0], [0, 0, -Math.PI * 0.55], mug); mesh(cyl(0.38, 0.02), plastic('#2b1508', {roughness: 0.08}), [0, 0.8, 0], [0, 0, 0], mug); mug.position.set(2.75, 0, -1.9); scene.add(mug);
  const page = new THREE.MeshPhysicalMaterial({roughness: 0.9, map: canvas(512, 700, (x) => { x.fillStyle = '#f6efdf'; x.fillRect(0, 0, 512, 700); x.strokeStyle = '#b9cbd8'; for (let y = 70; y < 690; y += 34) { x.beginPath(); x.moveTo(0, y); x.lineTo(512, y); x.stroke(); } x.strokeStyle = '#d98b84'; x.beginPath(); x.moveTo(70, 0); x.lineTo(70, 700); x.stroke(); })});
  const note = new THREE.Group(); mesh(box(1.9, 0.14, 2.6, 0.03), plastic('#30475e', {roughness: 0.7}), [0, 0.07, 0], [0, 0, 0], note); mesh(new THREE.PlaneGeometry(1.8, 2.5), page, [0, 0.145, 0], [-Math.PI / 2, 0, 0], note); const wire = copies(new THREE.TorusGeometry(0.09, 0.014, 8, 20), M.steel(), 18); for (let i = 0; i < 18; i++) put(wire, i, -0.85 + i * 0.1, 0.12, -1.3, 1, 0, Math.PI / 2, 0); note.add(wire); note.position.set(2.5, 0, 1.6); note.rotation.y = -0.3; scene.add(note);
  const pencil = new THREE.Group(); mesh(cyl(0.055, 1.9, 6), plastic('#e0a51c', {roughness: 0.5}), [0, 0, 0], [0, 0, 0], pencil); mesh(cyl(0.055, 0.22, 24, 0.006), plastic('#d9b98c', {roughness: 0.9}), [0, 1.05, 0], [0, 0, 0], pencil); mesh(cyl(0.058, 0.16, 24), M.brass(), [0, -1, 0], [0, 0, 0], pencil); mesh(cyl(0.055, 0.14, 24), plastic('#d77f78', {roughness: 0.9}), [0, -1.13, 0], [0, 0, 0], pencil); pencil.position.set(2.4, 0.2, 1.5); pencil.rotation.set(Math.PI / 2, 0, 0.75); scene.add(pencil);
  // the window the sun comes through: never in shot, only its shadow
  const sun: V3 = [-0.72, 0.78, 0.5], su = new THREE.Vector3(...sun).normalize(), win = new THREE.Group(), blind = new THREE.MeshBasicMaterial({color: '#e8e2d6'});
  const pane = (w: number, h: number, x: number, y: number) => mesh(new THREE.BoxGeometry(w, h, 0.12), blind, [x, y, 0], [0, 0, 0], win);
  for (const x of [-1.15, 1.15]) pane(0.2, 9, x, 0); for (const y of [-2.2, 0.3, 2.8]) pane(7, 0.2, 0, y); pane(5, 14, -6, 0); pane(5, 14, 6, 0); pane(17, 4, 0, 6.5); pane(17, 4, 0, -6.2);
  win.position.copy(su).multiplyScalar(13); win.lookAt(0, 0, 0); scene.add(win);

  // ---------- the hero: a rotary desk phone ----------
  scene.add(hero); const shell = new THREE.Group(), hand = new THREE.Group(), teal = plastic(TEAL), metal = M.steel(), chrome = M.chrome(); hero.add(shell); shell.add(hand);
  const side = new THREE.Shape(); side.moveTo(-1.02, 0.1); side.lineTo(1.02, 0.1); side.quadraticCurveTo(1.16, 0.12, 1.12, 0.3); side.quadraticCurveTo(1.08, 0.42, 0.95, 0.52); side.lineTo(0.1, 1.12); side.quadraticCurveTo(0, 1.2, -0.12, 1.2); side.lineTo(-0.72, 1.2); side.quadraticCurveTo(-0.88, 1.2, -0.93, 1.05); side.quadraticCurveTo(-1.02, 0.6, -1.12, 0.3); side.quadraticCurveTo(-1.14, 0.12, -1.02, 0.1);
  const bodyG = new THREE.ExtrudeGeometry(side, {depth: 1.66, bevelEnabled: true, bevelSize: 0.13, bevelThickness: 0.16, bevelSegments: 8, curveSegments: 20}); bodyG.translate(0, 0, -0.83); bodyG.rotateY(-Math.PI / 2); { const p = bodyG.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1.04 - 0.14 * p.getY(i))); }
  mesh(soft(bodyG, 0.7), teal, [0, 0.02, 0], [0, 0, 0], shell);
  // cradle and plungers
  for (const x of [-0.62, 0.62]) { for (const z of [-0.66, -0.08]) mesh(box(0.2, 0.34, 0.12, 0.05), teal, [x, 1.4, z], [0, 0, 0], shell); mesh(cyl(0.045, 0.16, 24), plastic('#f4f1ea'), [x, 1.36, -0.37], [0, 0, 0], shell); }
  // handset
  const arch = new THREE.CatmullRomCurve3([[-1.03, 1.5], [-0.97, 1.62], [-0.78, 1.73], [-0.35, 1.79], [0.35, 1.79], [0.78, 1.73], [0.97, 1.62], [1.03, 1.5]].map(([x, y]) => new THREE.Vector3(x, y, -0.37))).getPoints(48);
  mesh(sweep(arch, circle(1, 32).map(([a, b]) => [a * 0.17, b * 0.14] as [number, number])), teal, [0, 0, 0], [0, 0, 0], hand);
  for (const x of [-1, 1]) { const cup = new THREE.Group(); mesh(lathe([[0, 0.24], [0.1, 0.235], [0.18, 0.2], [0.25, 0.13], [0.295, 0.04], [0.312, -0.05], [0.312, -0.14], [0.3, -0.165], [0.28, -0.175], [0, -0.175]]), teal, [0, 0, 0], [0, 0, 0], cup); mesh(new THREE.TorusGeometry(0.312, 0.008, 8, 48), plastic('#135b56'), [0, -0.04, 0], [Math.PI / 2, 0, 0], cup); cup.position.set(x * 1.05, 1.42, -0.37); cup.rotation.z = x * 0.16; hand.add(cup); }
  // dial, on the sloping face
  const dial = new THREE.Group(), wheel = new THREE.Group(); dial.position.set(0, 0.945, 0.635); dial.rotation.x = -0.955; shell.add(dial);
  const at = (i: number) => TAU * (0.165 + i * 0.0785); // hole i (digit i + 1), anticlockwise from one o'clock
  const DIG = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], LET = ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PRS', 'TUV', 'WXY', 'OPER'];
  mesh(cyl(0.66, 0.07, 96), teal, [0, 0, 0], [Math.PI / 2, 0, 0], dial); mesh(new THREE.TorusGeometry(0.645, 0.022, 16, 96), chrome, [0, 0, 0.035], [0, 0, 0], dial);
  mesh(new THREE.CircleGeometry(0.62, 96), new THREE.MeshPhysicalMaterial({roughness: 0.5, clearcoat: 0.5, map: canvas(1024, 1024, (x) => { x.fillStyle = CREAM; x.fillRect(0, 0, 1024, 1024); x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 10; i++) { const a = at(i), px = 512 + Math.cos(a) * 0.45 * 825, py = 512 - Math.sin(a) * 0.45 * 825; x.fillStyle = '#1d1a16'; x.font = `600 ${LET[i] ? 62 : 80}px "Segoe UI",Arial`; x.fillText(DIG[i], px, py + (LET[i] ? 20 : 4)); x.fillStyle = '#a63a2a'; x.font = '700 26px "Segoe UI",Arial'; x.fillText(LET[i], px, py - 30); } })}), [0, 0, 0.037], [0, 0, 0], dial);
  const disc = new THREE.Shape(); disc.absarc(0, 0, 0.59, 0, TAU, false); for (let i = 0; i < 10; i++) { const h = new THREE.Path(); h.absarc(Math.cos(at(i)) * 0.45, Math.sin(at(i)) * 0.45, 0.092, 0, TAU, true); disc.holes.push(h); }
  mesh(new THREE.ExtrudeGeometry(disc, {depth: 0.025, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 72}), plastic('#e9dfc8', {roughness: 0.3}), [0, 0, 0.055], [0, 0, 0], wheel); dial.add(wheel);
  mesh(new THREE.TorusGeometry(0.255, 0.014, 12, 64), chrome, [0, 0, 0.115], [0, 0, 0], wheel); mesh(new THREE.CircleGeometry(0.25, 64), new THREE.MeshPhysicalMaterial({roughness: 0.55, clearcoat: 1, clearcoatRoughness: 0.05, map: canvas(512, 512, (x) => { x.fillStyle = '#e4dcc9'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#1d1a16'; x.textAlign = 'center'; x.font = '700 84px "Segoe UI",Arial'; x.fillText('212', 256, 215); x.fillText('555-0134', 256, 310); x.fillStyle = '#a63a2a'; x.fillRect(90, 345, 332, 10); })}), [0, 0, 0.114], [0, 0, 0], wheel);
  mesh(box(0.05, 0.2, 0.03, 0.012), chrome, [0.555, -0.24, 0.13], [0, 0, 0.95], dial); // finger stop

  // ---------- inside, on the base plate ----------
  mesh(box(1.86, 0.07, 2.14, 0.03), metal, [0, 0.11, 0], [0, 0, 0], hero); for (const x of [-0.75, 0.75]) for (const z of [-0.85, 0.85]) { mesh(cyl(0.13, 0.08, 32), M.rubber(), [x, 0.04, z], [0, 0, 0], hero); mesh(cyl(0.05, 0.04, 6), M.brass(), [x * 1.08, 0.16, z * 1.1], [0, 0, 0], hero); }
  const gong = (x: number) => { const g = new THREE.Group(); mesh(lathe([[0.06, 0.34], [0.2, 0.33], [0.33, 0.27], [0.4, 0.15], [0.42, 0.02], [0.435, 0], [0.4, 0], [0.38, 0.14], [0.3, 0.24], [0.06, 0.3]]), M.brass(), [0, 0, 0], [0, 0, 0], g); mesh(cyl(0.075, 0.05, 6), metal, [0, 0.36, 0], [0, 0, 0], g); mesh(cyl(0.05, 0.4, 24), metal, [0, 0, 0], [0, 0, 0], g); g.position.set(x, 0.42, 0.55); hero.add(g); return g; };
  const bells = [gong(-0.46), gong(0.46)], clap = new THREE.Group(); mesh(cyl(0.018, 0.62, 12), metal, [0, 0, 0.31], [Math.PI / 2, 0, 0], clap); mesh(new THREE.SphereGeometry(0.065, 32, 20), chrome, [0, 0, 0.64], [0, 0, 0], clap); clap.position.set(0, 0.5, -0.1); hero.add(clap);
  // the coil that drives the clapper: a wound copper bobbin
  const turns = copies(new THREE.TorusGeometry(0.19, 0.0105, 8, 48), M.copper(), 44); for (let i = 0; i < 44; i++) put(turns, i, -0.42 + i * 0.0195, 0.42, -0.28, 1, 0, Math.PI / 2, 0); hero.add(turns); mesh(cyl(0.18, 0.86, 32), M.copper(), [0, 0.42, -0.28], [0, 0, Math.PI / 2], hero); for (const x of [-0.46, 0.46]) mesh(box(0.05, 0.5, 0.5, 0.02), plastic('#7b2d22', {roughness: 0.6}), [x, 0.42, -0.28], [0, 0, 0], hero);
  // terminal block with screws, and coloured wires
  mesh(box(1.5, 0.3, 0.42, 0.03), plastic('#c9c3b4', {roughness: 0.6}), [0, 0.3, -0.8], [0, 0, 0], hero); for (let i = 0; i < 9; i++) { mesh(cyl(0.05, 0.04, 24), M.brass(), [-0.62 + i * 0.155, 0.46, -0.8], [0, 0, 0], hero); mesh(new THREE.BoxGeometry(0.08, 0.012, 0.016), M.rubber(), [-0.62 + i * 0.155, 0.481, -0.8], [0, i, 0], hero); }
  ['#c0392b', '#3c8d4f', '#e2b33a', '#2c5fa3', '#e8e4da', '#33302c'].forEach((c, i) => { const x = -0.62 + i * 0.155 * 1.6, s = i % 2 ? 1 : -1, p = new THREE.CatmullRomCurve3([new THREE.Vector3(x, 0.47, -0.76), new THREE.Vector3(x + 0.03, 0.66, -0.62), new THREE.Vector3(x + s * 0.12, 0.6 + 0.05 * (i % 3), -0.4), new THREE.Vector3(s * (0.6 + 0.05 * i), 0.38, -0.1), new THREE.Vector3(s * (0.78 - 0.02 * i), 0.18, 0.12)]).getPoints(40); mesh(sweep(p, circle(0.022, 12)), plastic(c, {roughness: 0.5}), [0, 0, 0], [0, 0, 0], hero); });
  // coiled cord, lying on the desk
  const way = new THREE.CatmullRomCurve3(([[-1.22, 1.3, -0.4], [-1.5, 0.75, -0.3], [-1.75, 0.16, 0.2], [-1.9, 0.12, 0.95], [-1.5, 0.12, 1.55], [-1.75, 0.12, 2.15], [-2.5, 0.12, 2.1], [-2.7, 0.12, 1.2], [-2.3, 0.12, -0.2], [-1.6, 0.14, -0.95], [-0.8, 0.14, -1.0]] as V3[]).map((p) => new THREE.Vector3(...p))), fr = way.computeFrenetFrames(900), pts = way.getSpacedPoints(900);
  const coil = pts.map((p, i) => { const a = i * 0.62, k = 0.085 * smooth(0, 60, i) * (1 - smooth(840, 900, i)), up = new THREE.Vector3(0, 1, 0), sd = up.clone().cross(fr.tangents[i]).normalize(), u2 = fr.tangents[i].clone().cross(sd); return p.clone().addScaledVector(sd, Math.cos(a) * k).addScaledVector(u2, Math.sin(a) * k); });
  const cord = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 3600, 0.026, 8), plastic(TEAL, {roughness: 0.45}));

  const cp = cord.geometry.attributes.position, c0 = (cp.array as Float32Array).slice(); // the cord's top end rises with the handset
  const stretch = (o: number) => { for (let i = 0; i < cp.count; i++) { const k = 1 - smooth(0, 0.3, Math.floor(i / 9) / 3600); if (k > 0) { cp.setY(i, c0[i * 3 + 1] + o * 1.75 * k); cp.setZ(i, c0[i * 3 + 2] - o * 0.1 * k); } } cp.needsUpdate = true; };
  const push = curve([[0, 15], [1.5, 7.6], [2.9, 6.6], [4.1, 12.6], [6, 11.6]]), az = curve([[0, 26], [1.5, 14], [2.9, 2], [4.1, 24], [6, 36]]), el = curve([[0, 13], [1.5, 26], [2.9, 34], [4.1, 20], [6, 25]]), ty = curve([[0, 2.0], [1.5, 1.0], [2.9, 0.85], [4.1, 1.75], [6, 1.65]]);
  const spin = curve([[1.45, 0], [2.0, 1], [2.08, 1], [2.75, 0]]), open = curve([[2.85, 0], [3.0, -0.012], [3.95, 1.04], [4.3, 1], [6, 1.03]]);
  return {scene, day: {sun, centre: [0, 2, -1.5], span: 24, probe: [0, 2.2, 1.6], hide: hero, steps: 16, softness: 0.005}, update: (t): Shot => {
    const ring = t < 1.35 ? smooth(0, 0.04, t) * (1 - smooth(1.15, 1.35, t)) : t > 4.1 ? smooth(4.1, 4.2, t) : 0, w = Math.sin(t * TAU * 11), o = open(t);
    clap.rotation.y = ring * w * 0.32; bells.forEach((b, i) => { b.rotation.z = ring * Math.sin(t * TAU * 22 + i) * 0.02; });
    hand.position.set(ring * w * 0.008, ring * Math.abs(w) * 0.035 * (1 - clamp(o)), 0); hand.rotation.z = ring * w * 0.012 * (1 - clamp(o));
    wheel.rotation.z = -spin(t) * 1.94; shell.position.set(0, o * 1.75, -0.25 * o); shell.rotation.x = -0.1 * o; stretch(o);
    leaves.forEach((g, i) => { g.rotation.z = 0.02 * Math.sin(t * 1.3 + i); });
    return {at: [0, ty(t), 0.1], dist: push(t), az: az(t), el: el(t), fov: 26, focus: 0.55 + 0.35 * smooth(1, 1.6, t) * (1 - smooth(2.9, 3.8, t)), speed: 260};
  }};
};

export const DeskTest: React.FC<{blur?: number}> = ({blur = 3}) => { const f = useCurrentFrame(), {fps, width, height} = useVideoConfig(); return <AbsoluteFill><Stage t={f / fps} fps={fps} width={width} height={height} build={build} blur={blur} /></AbsoluteFill>; };
