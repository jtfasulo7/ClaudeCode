import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import data from '../public/voice/words.json';
import {Stage, type Label, type Shot, type World} from './engine/Stage';
import {clamp, mix, rimmed, rng, smooth, TAU} from './engine/surfaces';
import {Build, circle, copies, glowLine, put, sweep, type V3} from './engine/kit';
import {at, type Word} from './timing';

/** Why your voice sounds wrong on a recording. Draft 2, in the diagram style: a still long lens, a magnified cut-away of the
 * ear drawn like a technical figure, hairline wave lines, small labels on leader lines, a cut on every phrase.
 * Three sets, far apart, shown one at a time: SEC (the ear cut open, upright: canal at the top, cochlea at the bottom),
 * HEAD (a dark silhouette in profile) and DESK (the phone recording). Blue = sound through the air, amber = through the bone.
 * Every moment is read from the narration (public/voice/words.json). */
const words: Word[] = data;
const w = (s: string, n = 0) => at(words, s, n);
const T = {
  head: w('head'), when: w('when'), mouth: w('mouth'), ear: w('ear'), down: w('down'), canal: w('canal'), drum: w('eardrum'), three: w('three'), coch: w('cochlea'),
  but: w('but'), vocal: w('vocal'), skull: w('skull'), travels: w('travels'), coch2: w('cochlea', 1), no: w('no'), picky: w('picky'), deep: w('deep'), so: w('so'), bass: w('bass'), now: w('now'), mic: w('microphone'),
  gone: w('gone'), left: w("what's"), tryIt: w('try'), plug: w('plug'), boom: w('boom'), so2: w('so', 1), everyone: w('everyone', 1), heard: w('heard'), end: words[words.length - 1].e,
};
export const VOICE = {total: T.end + 1.4};

const SEC: V3 = [0, 0, 0], HEAD: V3 = [0, 0, -600], DESK: V3 = [600, 0, 0];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const s3 = (p: V3) => add(SEC, p), h3 = (p: V3) => add(HEAD, p), d3 = (p: V3) => add(DESK, p);
const v3 = (p: V3) => new THREE.Vector3(...p);
const spline = (pts: V3[], n = 120) => new THREE.CatmullRomCurve3(pts.map(v3), false, 'centripetal').getSpacedPoints(n);
const BLUE = '#6cc6ff', AMBER = '#ffb347';
const CANAL_TOP = 11, DRUM_Y = 0.2, CO: V3 = [0.9, -5.6, 0]; // section landmarks (units ~ 1 mm, magnified)

const build = (): World => {
  const scene = new THREE.Scene(), sec = new THREE.Group(), head = new THREE.Group(), desk = new THREE.Group();
  sec.position.set(...SEC); head.position.set(...HEAD); desk.position.set(...DESK); scene.add(sec, head, desk);
  const r = rng(11);

  // ---------- SEC: the ear, cut open ----------
  // temporal bone: a slab with the canal, the middle-ear cavity and the cochlea hollowed out of it
  const bone = new THREE.Shape(); bone.moveTo(-7, -11); bone.lineTo(7.5, -11); bone.lineTo(7.5, 8.5); bone.lineTo(1.6, 8.5); bone.lineTo(1.3, 1.2); bone.lineTo(2.6, 0.6); bone.lineTo(2.8, -3.0); bone.lineTo(-1.4, -3.2); bone.lineTo(-1.6, 0.6); bone.lineTo(-1.3, 1.2); bone.lineTo(-1.6, 8.5); bone.lineTo(-7, 8.5); bone.lineTo(-7, -11);
  const coHole = new THREE.Path(); coHole.absarc(CO[0], CO[1], 2.35, 0, TAU, false); bone.holes.push(coHole);
  const boneM = new THREE.MeshPhysicalMaterial({color: '#d8c8a6', roughness: 0.7, emissive: '#ff8a2a', emissiveIntensity: 0, sheen: 0.3, sheenColor: new THREE.Color('#fff1d0')});
  const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(bone, {depth: 4, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 3, curveSegments: 48}), boneM); slab.position.z = -4; slab.receiveShadow = true; sec.add(slab);
  // spongy bone: pores across the cut face, kept off the hollows
  const PN = 420, pores = copies(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({color: '#8d7652', roughness: 0.95}), PN, false); sec.add(pores);
  for (let i = 0, n = 0; n < PN && i < 9000; i++) {
    const x = mix(-6.8, 7.3, r()), y = mix(-10.8, 8.3, r()), hollow = (Math.abs(x) < 1.8 && y > 0.4) || (x > -1.7 && x < 3.0 && y > -3.4 && y < 1.4) || Math.hypot(x - CO[0], y - CO[1]) < 2.6;
    if (hollow) continue; const s = 0.06 + r() ** 2 * 0.22; put(pores, n++, x, y, 0.13, [s, s, 0.05]);
  }
  // skin over the top, either side of the opening
  const skinM = new THREE.MeshPhysicalMaterial({color: '#c58f74', roughness: 0.55, sheen: 0.5, sheenColor: new THREE.Color('#ffb59a')});
  const sb = new Build(2); sb.box(skinM, 5.4, 1.4, 4.6, [-4.3, 9.1, -2], [0, 0, 0], 0.5); sb.box(skinM, 5.9, 1.4, 4.6, [4.6, 9.1, -2], [0, 0, 0], 0.5); sec.add(sb.done());
  // the canal lining: soft pink skin, fine hairs near the opening, specks of wax
  const lining = new THREE.MeshPhysicalMaterial({color: '#b8645a', roughness: 0.5, emissive: '#2a0806', emissiveIntensity: 0.5, side: THREE.DoubleSide});
  for (const sx of [-1, 1]) { const wall = spline([[sx * 1.62, CANAL_TOP - 1.2, 0], [sx * 1.5, 6, 0], [sx * 1.28, 2.6, 0], [sx * 1.32, 1.25, 0]], 60); sec.add(new THREE.Mesh(sweep(wall, circle(0.22, 14), 0.7), lining)); }
  const HN = 90, hairs = copies(new THREE.CylinderGeometry(0.012, 0.025, 1, 5).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({color: '#3a2418', roughness: 0.6}), HN, false); sec.add(hairs);
  for (let i = 0; i < HN; i++) { const sx = i % 2 ? 1 : -1, y = mix(9.6, 6.2, r() ** 1.5); put(hairs, i, sx * 1.42, y, -0.3 + r() * 0.6, [1, 0.35 + r() * 0.45, 1], 0, 0, sx * (1.2 + r() * 0.5)); }
  const WN = 14, wax = copies(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({color: '#b88a3a', roughness: 0.4}), WN, false); sec.add(wax);
  for (let i = 0; i < WN; i++) put(wax, i, i % 2 ? 1.36 : -1.36, mix(9.3, 5, r()), 0.15 + r() * 0.2, 0.05 + r() * 0.08);
  // eardrum: a thin pearly cone, pulled in at its centre by the hammer's handle
  const drumM = new THREE.MeshPhysicalMaterial({color: '#f0d2c0', roughness: 0.25, transmission: 0.35, thickness: 0.1, emissive: '#4a1e12', emissiveIntensity: 0.3, side: THREE.DoubleSide});
  const drum = new THREE.Mesh(new THREE.ConeGeometry(1.32, 0.35, 64, 6, true).rotateX(Math.PI), drumM); drum.position.set(0, DRUM_Y + 0.9, 0); sec.add(drum);
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.07, 10, 64).rotateX(Math.PI / 2), lining); rimRing.position.set(0, DRUM_Y + 1.07, 0); sec.add(rimRing);
  // the three bones: hammer (malleus), anvil (incus), stirrup (stapes), each a chain of tapering beads merged into one form
  const ossM = new THREE.MeshPhysicalMaterial({color: '#f1e4c8', roughness: 0.35, clearcoat: 0.4, emissive: '#ffb347', emissiveIntensity: 0});
  const limb = (b: Build, pts: V3[], r0: number, r1: number, n = 30) => spline(pts, n).forEach((p, i) => b.add(ossM, new THREE.SphereGeometry(mix(r0, r1, i / n), 14, 10), [p.x, p.y, p.z]));
  const hb = new Build(2); limb(hb, [[0, 1.05, 0], [-0.1, 0.1, 0], [-0.25, -0.75, 0]], 0.09, 0.2); hb.add(ossM, new THREE.SphereGeometry(0.42, 24, 18), [-0.35, -1.0, 0], [0, 0, 0], [1, 1.2, 0.9]);
  const ab = new Build(2); ab.add(ossM, new THREE.SphereGeometry(0.4, 24, 18), [0.25, -1.05, 0], [0, 0, 0], [1.1, 1, 0.9]); limb(ab, [[0.45, -1.2, 0], [0.75, -1.7, 0], [0.85, -2.0, 0]], 0.13, 0.08);
  const stb = new Build(2); limb(stb, [[0.85, -2.0, 0], [0.55, -2.35, 0], [0.55, -2.85, 0]], 0.07, 0.06, 16); limb(stb, [[0.85, -2.0, 0], [1.15, -2.35, 0], [1.15, -2.85, 0]], 0.07, 0.06, 16); stb.cyl(ossM, 0.42, 0.12, [0.85, -2.95, 0], 'y', 28);
  const ossicles = [hb.done(), ab.done(), stb.done()]; ossicles.forEach((o) => sec.add(o));
  // cochlea, cut open: a coiled tube 2.75 turns, rows of hair cells along its inner edge, the nerve leaving its core
  const cochM = new THREE.MeshPhysicalMaterial({color: '#e9b6a2', roughness: 0.4, transmission: 0.2, thickness: 0.3, emissive: '#000000'});
  const coil = Array.from({length: 260}, (_, i) => { const u = i / 259, a = -Math.PI / 2 + u * 2.75 * TAU, rr = mix(1.95, 0.32, u ** 0.85); return new THREE.Vector3(CO[0] + Math.cos(a) * rr, CO[1] + Math.sin(a) * rr, -0.2 + u * 0.1); });
  sec.add(new THREE.Mesh(sweep(coil, circle(0.3, 20), 0.7), cochM));
  const HC = 340, cells = copies(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 6), new THREE.MeshStandardMaterial({color: '#1a0f0a', emissive: '#ffffff', emissiveIntensity: 1}), HC, false); sec.add(cells);
  const cellAt = (i: number) => { const u = i / (HC - 1), a = -Math.PI / 2 + u * 2.75 * TAU, rr = mix(1.95, 0.32, u ** 0.85) - 0.24; return {x: CO[0] + Math.cos(a) * rr, y: CO[1] + Math.sin(a) * rr, a}; };
  const cellsM = cells.material as THREE.MeshStandardMaterial;
  const nerve = Array.from({length: 22}, (_, i) => glowLine(spline([[CO[0] + (i - 11) * 0.03, CO[1] + 0.05 * (i - 11), 0.3], [CO[0] + 2.6, CO[1] - 1.2 + (i - 11) * 0.06, 0.3], [CO[0] + 6, CO[1] - 3.4 + (i - 11) * 0.09, 0.3]], 40), '#f3d9a0', 1.2));
  nerve.forEach((n) => sec.add(n.line));
  // sound in the air: wavefronts sliding down the canal, each a hairline arc spanning it
  const FN = 9, fronts = Array.from({length: FN}, () => { const g = glowLine(Array.from({length: 33}, (_, j) => { const u = j / 32; return [mix(-1.3, 1.3, u), -0.35 * Math.sin(u * Math.PI), 0.6] as V3; }), BLUE, 2.6); sec.add(g.line); return g; });
  // sound in the bone: amber rings spreading up from the jaw below, through the slab, into the cochlea
  const RN = 7, rings = Array.from({length: RN}, () => { const g = glowLine(Array.from({length: 97}, (_, j) => { const a = Math.PI * (0.08 + 0.84 * (j / 96)); return [Math.cos(a), Math.sin(a), 0.7] as V3; }), AMBER, 3.2); sec.add(g.line); return g; });
  // the finger that plugs the ear: a fingertip with ridges, coming down into the canal
  const ridge = document.createElement('canvas'); ridge.width = ridge.height = 512; { const x = ridge.getContext('2d')!; x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512); x.strokeStyle = '#ffffff'; x.lineWidth = 5; for (let i = 0; i < 40; i++) { x.beginPath(); x.ellipse(256, 300, 10 + i * 9, 6 + i * 7, 0, 0, TAU); x.stroke(); } }
  const fingerM = new THREE.MeshPhysicalMaterial({color: '#d29a80', roughness: 0.5, sheen: 0.6, sheenColor: new THREE.Color('#ffc2a6'), bumpMap: new THREE.CanvasTexture(ridge), bumpScale: 0.6});
  const finger = new THREE.Mesh(new THREE.CapsuleGeometry(1.9, 6, 12, 32), fingerM); sec.add(finger);

  // ---------- HEAD: dark silhouettes in profile, facing +x ----------
  const sil = rimmed({color: '#15181d', roughness: 0.6}, '#3f6fa8', 2.2);
  const headG = new THREE.SphereGeometry(1, 128, 96), hp = headG.attributes.position, q = new THREE.Vector3();
  for (let i = 0; i < hp.count; i++) {
    q.fromBufferAttribute(hp, i); const low = smooth(0.1, -0.7, q.y), side = q.z * q.z;
    let x = q.x * 4.3 + low * Math.max(0, q.x) * 0.6 - low * Math.max(0, -q.x) * 1.6; const y = q.y * 5.4 + 0.6, z = q.z * 3.9 * mix(1, 0.8, low);
    x += 0.95 * Math.exp(-((q.y + 0.12) ** 2) / 0.012 - side / 0.008) * smooth(0.6, 0.95, q.x) + 0.35 * Math.exp(-((q.y - 0.28) ** 2) / 0.01 - side / 0.06) * smooth(0.5, 0.9, q.x) + 0.3 * Math.exp(-((q.y + 0.47) ** 2) / 0.004 - side / 0.03) * smooth(0.6, 0.95, q.x) + 0.35 * Math.exp(-((q.y + 0.78) ** 2) / 0.01 - side / 0.05) * smooth(0.4, 0.9, q.x);
    hp.setXYZ(i, x, y, z);
  }
  headG.computeVertexNormals();
  const people = [[0, 0, 0, 0], [12, 0, -6, Math.PI - 0.45], [17.5, -0.5, 5, Math.PI + 0.35]].map(([x, y, z, ry], i) => {
    const g = new THREE.Group(), nk = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.3, 4.5, 40), sil), sh = new Build(2); nk.position.set(-0.3, -6.4, 0); sh.box(sil, 8.5, 7, 14, [-0.8, -11.5, 0], [0, 0, 0.12], 3); g.add(new THREE.Mesh(headG, sil), nk, sh.done());
    g.position.set(x, y, z); g.rotation.y = ry; head.add(g); return {g, i};
  });
  // the skull inside the silhouette, drawn as a faint amber mesh that lights when the bone carries sound
  const skullM = new THREE.MeshBasicMaterial({color: AMBER, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, wireframe: true});
  const skull = new THREE.Mesh(headG.clone().scale(0.9, 0.9, 0.9), skullM); skull.position.set(0.1, -0.1, 0.2); head.add(skull);
  const MOUTH: V3 = [4.6, -2.0, 0.6], EARP: V3 = [-0.6, 0.2, 3.9], LARYNX: V3 = [1.6, -6.4, 0];
  const mouthArcs = Array.from({length: 7}, () => { const g = glowLine(Array.from({length: 49}, (_, j) => { const a = -0.9 + 1.8 * (j / 48); return [Math.cos(a), Math.sin(a), 0] as V3; }), BLUE, 2.4); head.add(g.line); return g; });
  const airToEar = glowLine(spline([MOUTH, [7.4, -0.2, 2.6], [5, 1.6, 5.6], [1.2, 1.2, 5.4], EARP], 120), BLUE, 2.4); head.add(airToEar.line);
  const boneUp = Array.from({length: 6}, (_, i) => glowLine(spline([add(LARYNX, [0, 0, (i - 2.5) * 0.25]), [1.2, -4.2, 0.6 + i * 0.12], [0.6, -1.8, 1.6 + i * 0.1], add(EARP, [0.2, 0, -1.1])], 80), AMBER, 2.2)); boneUp.forEach((b) => head.add(b.line));
  const voiceBox = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.18, 12, 36).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({color: AMBER})); voiceBox.position.set(...LARYNX); head.add(voiceBox);
  const toListeners = [[9.8, 0.4, -4.8], [15.2, 0.0, 4.4]].map(([x, y, z]) => glowLine(spline([MOUTH, [9, -1, z * 0.3], [x - 4, y + 0.6, z * 0.8], [x, y, z]], 100), BLUE, 2.2)); toListeners.forEach((l) => head.add(l.line));

  // ---------- DESK: the phone recording you ----------
  const top = new Build(2); top.box(new THREE.MeshPhysicalMaterial({color: '#3b2a20', roughness: 0.45, clearcoat: 0.3}), 40, 1, 30, [0, -0.5, 0], [0, 0, 0], 0.2); desk.add(top.done());
  const UI = document.createElement('canvas'); UI.width = 540; UI.height = 1140; const ui = UI.getContext('2d')!, uiTex = new THREE.CanvasTexture(UI); uiTex.colorSpace = THREE.SRGBColorSpace;
  const phone = new THREE.Group(), pb = new Build(2); pb.box(new THREE.MeshPhysicalMaterial({color: '#2a2d33', roughness: 0.25, metalness: 0.85}), 7.2, 15.2, 0.8, [0, 0, 0], [0, 0, 0], 1.1);
  for (let i = 0; i < 6; i++) pb.cyl(new THREE.MeshStandardMaterial({color: '#050505'}), 0.08, 0.3, [-0.9 + i * 0.36, -7.62, 0], 'y', 10);
  phone.add(pb.done());
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(6.7, 14.6), new THREE.MeshPhysicalMaterial({map: uiTex, emissiveMap: uiTex, emissive: '#ffffff', emissiveIntensity: 0.95, roughness: 0.08, clearcoat: 1})); glass.position.z = 0.41; phone.add(glass);
  phone.position.set(0, 7.1, 0); phone.rotation.x = -0.18; desk.add(phone);
  const MIC: V3 = [0, 0, 1.2];
  const micArcs = Array.from({length: 6}, () => { const g = glowLine(Array.from({length: 41}, (_, j) => { const a = Math.PI * (0.15 + 0.7 * (j / 40)); return [Math.cos(a), Math.sin(a), 0] as V3; }), BLUE, 2.2); g.line.rotation.x = Math.PI * 0.5 + 0.3; desk.add(g.line); return g; });
  const dustP = Float32Array.from({length: 1800}, (_, i) => (i % 3 === 0 ? (r() - 0.5) * 40 : i % 3 === 1 ? r() * 24 : (r() - 0.5) * 20));
  desk.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dustP, 3)), new THREE.PointsMaterial({color: '#9aa4b2', size: 0.05, transparent: true, opacity: 0.5})));
  /** The voice-memo screen: a two-layer waveform (bass in amber under the air in blue), a timer, the record button. */
  const drawUI = (t: number, bassK: number, live: boolean) => {
    const W = UI.width; ui.fillStyle = '#07090c'; ui.fillRect(0, 0, W, UI.height);
    ui.fillStyle = '#e8ebf0'; ui.font = '600 34px "Segoe UI", Arial'; ui.textAlign = 'center'; ui.fillText('New Recording', W / 2, 190);
    const secs = Math.max(0, t - (live ? T.now : 0)); ui.font = '300 74px "Segoe UI", Arial'; ui.fillText(`0:${String(Math.floor(secs) % 60).padStart(2, '0')}.${Math.floor((secs % 1) * 10)}`, W / 2, 300);
    for (let i = 0; i < 64; i++) {
      const x = 40 + (i / 63) * (W - 80), n = Math.abs(Math.sin(i * 1.3 + t * 7) * Math.sin(i * 0.47 - t * 3.1)), hb = (20 + 150 * n) * bassK, ha = 8 + 70 * Math.abs(Math.sin(i * 2.9 + t * 13));
      ui.fillStyle = 'rgba(255,179,71,0.9)'; ui.fillRect(x - 3, 560 - hb, 6, hb * 2); ui.fillStyle = 'rgba(108,198,255,0.95)'; ui.fillRect(x - 2, 560 - ha, 4, ha * 2);
    }
    ui.fillStyle = '#ff3b30'; ui.beginPath(); ui.arc(W / 2, 960, 52 + (live ? 4 * Math.sin(t * 6) : 0), 0, TAU); ui.fill(); ui.strokeStyle = '#ffffff'; ui.lineWidth = 6; ui.beginPath(); ui.arc(W / 2, 960, 66, 0, TAU); ui.stroke();
    uiTex.needsUpdate = true;
  };

  // ---------- shots ----------
  const look = (from: V3, to: V3, fov: number): Shot => {
    const d = [from[0] - to[0], from[1] - to[1], from[2] - to[2]], D = Math.hypot(...d);
    return {at: to, dist: D, az: (Math.atan2(d[0], d[2]) * 180) / Math.PI, el: (Math.asin(d[1] / D) * 180) / Math.PI, fov, fog: '#0e1013', haze: 0.02, env: 0.8, key: 0.9};
  };
  const front = (target: V3, D: number, fov: number, drift = 0, el = 0): Shot => look(add(target, [drift, D * Math.sin(el), D * Math.cos(el)]), target, fov); // a still, long-lens view of the section
  let labels: Label[] = [];

  const update = (t: number): Shot => {
    const k = (a: number, b: number) => smooth(a, b, t), L: Label[] = []; labels = L;
    const lab = (text: string, p: V3, dx: number, dy: number, a: number, b = 1e9, extra: Partial<Label> = {}) => { const o = k(a, a + 0.35) * (1 - k(b - 0.2, b)); if (o > 0) L.push({text, at: p, dx, dy, k: o, ...extra}); };
    // which set is on screen
    const inSec = (t >= T.down && t < T.but) || (t >= T.coch2 - 0.6 && t < T.now) || (t >= T.plug - 0.3 && t < T.so2);
    const inHead = !inSec && ((t >= T.when && t < T.down) || (t >= T.but && t < T.coch2 - 0.6) || t >= T.so2);
    sec.visible = inSec; head.visible = inHead; desk.visible = !inSec && !inHead; people.forEach((p) => { p.g.visible = p.i === 0 || t >= T.everyone - 0.4; });

    // air wavefronts in the canal: they flow while the air carries sound, and stop at the finger when it is plugged
    const airOn = (t > T.down && t < T.but) || (t > T.so && t < T.now), plugged = t > T.plug - 0.3 && t < T.so2;
    fronts.forEach((f, i) => { const life = (t * 0.55 + i / FN) % 1, y = mix(CANAL_TOP - 0.5, DRUM_Y + 1.2, life); f.line.position.set(0, plugged ? Math.max(y, 8.6) : y, 0); f.show((airOn ? 1 : plugged ? 0.25 : 0) * smooth(0, 0.12, life) * (1 - smooth(0.85, 1, life))); });
    // bone rings spreading up from below
    const boneOn = (t > T.coch2 - 0.6 && t < T.picky + 0.2) || (t > T.so && t < T.now) || plugged, hot = plugged ? 1.5 : 1;
    rings.forEach((g, i) => { const life = (t * 0.32 + i / RN) % 1, R = mix(2, 17, life); g.line.position.set(CO[0], -15, 0); g.line.scale.set(R, R, 1); g.show((boneOn ? 1 : 0) * smooth(0, 0.1, life) * (1 - smooth(0.7, 1, life)) * hot); });
    boneM.emissiveIntensity = (boneOn ? 0.12 + 0.08 * Math.sin(t * 4) : 0) * hot;
    // the parts respond
    const shake = airOn && t > T.drum ? 1 : plugged ? 0.15 : 0, beat = Math.sin(t * 34);
    drum.position.y = DRUM_Y + 0.9 - 0.08 * shake * beat; drum.scale.set(1, 1 + 0.6 * shake * beat, 1);
    ossicles.forEach((o, i) => { o.rotation.z = 0.03 * shake * Math.sin(t * 34 - i * 0.6); o.position.y = -0.04 * shake * Math.sin(t * 34 - i * 0.6); });
    ossM.emissiveIntensity = 0.5 * k(T.three, T.three + 0.3) * (1 - k(T.coch - 0.1, T.coch + 0.3));
    const blueIn = (t > T.coch && t < T.but) || (t > T.so && t < T.now) ? 1 : 0, amberIn = (t > T.coch2 && t < T.picky) || (t > T.so && t < T.now) || plugged ? 1 : 0;
    const wave = (i: number) => 0.5 + 0.5 * Math.sin(i * 0.12 - t * 9);
    for (let i = 0; i < HC; i++) { const c = cellAt(i), on = blueIn * (i > HC * 0.55 ? wave(i) : 0.15) + amberIn * (i < HC * 0.5 ? wave(i + 40) : 0.2) * hot; put(cells, i, c.x, c.y, 0.22, 1 + on * 0.8, 0, 0, c.a); }
    cellsM.emissive.setRGB(mix(1, 0.42, blueIn * (1 - amberIn)), mix(0.75, 0.78, blueIn), mix(0.3, 1, blueIn * (1 - amberIn))); cellsM.emissiveIntensity = 0.4 + 1.6 * Math.max(blueIn, amberIn);
    cochM.emissive.setRGB(0.25 * amberIn, 0.12 * amberIn + 0.1 * blueIn, 0.2 * blueIn);
    nerve.forEach((n, i) => n.show(Math.max(blueIn, amberIn) * 0.6, clamp((t - (T.coch + 0.2)) * 1.5 - i * 0.01)));
    const fIn = k(T.plug - 0.3, T.plug + 0.5); finger.position.set(0, mix(22, 12.6, fIn), 0); finger.visible = plugged;
    // the head: sound off the lips, the path to the ear, the bone route lighting up, the listeners at the end
    const talking = (t > T.when && t < T.down) || (t > T.but && t < T.coch2) || t > T.so2;
    mouthArcs.forEach((g, i) => { const life = (t * 0.8 + i / 7) % 1, R = mix(0.4, t > T.so2 ? 9 : 4.5, life); g.line.position.set(...MOUTH); g.line.scale.set(R, R, R); g.show(talking ? (1 - life) * 0.9 : 0); });
    airToEar.show(t < T.down ? 0.9 : t > T.but && t < T.no ? 0.9 : t >= T.no && t < T.coch2 ? 0.25 : 0, t < T.down ? k(T.mouth, T.ear + 0.3) : 1);
    boneUp.forEach((b, i) => b.show(t > T.vocal && t < T.coch2 ? 1 : 0, k(T.skull - 0.1 + i * 0.04, T.travels + 0.6 + i * 0.04)));
    voiceBox.visible = t > T.vocal - 0.1 && t < T.coch2; voiceBox.scale.setScalar(1 + 0.12 * Math.sin(t * 40));
    skullM.opacity = 0.08 * k(T.skull, T.skull + 0.5) * (t < T.coch2 ? 1 : 0); skull.visible = t < T.coch2;
    toListeners.forEach((l, i) => l.show(t > T.everyone ? 0.9 : 0, k(T.everyone + i * 0.15, T.heard + 0.3)));
    // the phone screen
    drawUI(t, t < T.when ? 1 : 1 - k(T.gone - 0.1, T.gone + 0.4), t >= T.now);
    micArcs.forEach((g, i) => { const life = (t * 0.7 + i / 6) % 1, R = mix(6, 0.6, life); g.line.position.set(MIC[0], MIC[1] + 0.8, MIC[2]); g.line.scale.set(R, R, R); g.show(t > T.now && t < T.tryIt ? life * 0.9 : 0); });

    // labels and camera, phrase by phrase
    const note = () => L.push({text: 'MAGNIFIED ILLUSTRATION', screen: [0.06, 0.95], dx: 1, k: 0.5});
    if (t < T.when) { lab('YOUR VOICE, RECORDED', d3([0, 15, 0.8]), 0, -90, 0.6, T.head); const q = k(0, T.when); return look(d3([mix(3.5, 2, q), mix(19, 17, q), mix(46, 41, q)]), d3([0, 5.6, 0]), 26); }
    if (t < T.down) { lab('MOUTH', h3(MOUTH), 130, 60, T.mouth); lab('EAR', h3(EARP), -150, -90, T.ear); return look(h3([3.5 + 0.4 * k(T.when, T.down), -1, 60]), h3([3.5, -1.8, 0]), 26); }
    if (t < T.but) {
      note();
      if (t < T.drum) { lab('EAR CANAL', s3([-1.6, 6.5, 0.6]), -150, -40, T.canal - 0.2); return front(s3([0, 1.5 - 0.3 * k(T.down, T.drum), 0]), 74, 20, 0.2 * (t - T.down)); }
      if (t < T.three) { lab('EARDRUM', s3([-1.1, DRUM_Y + 1.0, 0.4]), -170, 30, T.drum); return front(s3([0, DRUM_Y + 0.6, 0]), 30, 18, 0.05 * (t - T.drum), 0.1); }
      if (t < T.coch) { lab('HAMMER', s3([-0.4, -1.0, 0.4]), -160, -30, T.three); lab('ANVIL', s3([0.6, -1.2, 0.4]), 160, -40, T.three + 0.25); lab('STIRRUP', s3([1.15, -2.5, 0.3]), 150, 40, T.three + 0.5); return front(s3([0.4, -1.4, 0]), 26, 18, 0.04 * (t - T.three), 0.05); }
      lab('COCHLEA', s3([CO[0] - 2.2, CO[1] + 0.8, 0.4]), -140, -60, T.coch); lab('HAIR CELLS', s3([CO[0] + 1.3, CO[1] + 0.9, 0.3]), 120, -120, T.coch + 0.6); lab('TO THE BRAIN', s3([CO[0] + 4.6, CO[1] - 2.7, 0.3]), 40, 110, T.coch + 1.0);
      return front(s3([CO[0] + 0.3, CO[1], 0]), 38, 18, 0.05 * (t - T.coch), 0.05);
    }
    if (t < T.coch2 - 0.6) { lab('VOCAL CORDS', h3(LARYNX), 160, 70, T.vocal); lab('SKULL', h3([-2.5, 3.6, 3.0]), -120, -70, T.skull); return look(h3([2.5 + 0.4 * k(T.but, T.coch2), -1.6, 56]), h3([2.2, -2.4, 0]), 26); }
    if (t < T.now) {
      note();
      if (t < T.picky) { lab('BONE', s3([-4.5, -6, 0.3]), -60, 110, T.coch2 - 0.4); lab('NO AIR', s3([0, 5, 0.6]), 0, -10, T.no, T.picky, {color: '#9aa3ae'}); return front(s3([0.5, -3.5, 0]), 78, 20, 0.15 * (t - T.coch2)); }
      if (t < T.so) { lab('DEEP NOTES TRAVEL FAR', s3([3.5, -8.5, 0.6]), 60, 120, T.deep - 0.2, 1e9, {color: AMBER}); return front(s3([1.5, -9, 0]), 46, 20, 0.1 * (t - T.picky)); }
      lab('AIR', s3([-1.4, 3.6, 0.6]), -120, -30, T.so + 0.2, 1e9, {color: BLUE}); lab('BONE', s3([CO[0] - 2.4, CO[1] - 2.4, 0.4]), -120, 60, T.so + 0.5, 1e9, {color: AMBER}); lab('WHAT YOU HEAR', s3([CO[0] + 0.8, CO[1] + 1.2, 0.4]), 130, -80, T.bass - 0.2);
      return front(s3([0.6, -2.4, 0]), 62, 20, 0.08 * (t - T.so));
    }
    if (t < T.plug - 0.3) {
      lab('MICROPHONE', d3(MIC), 140, 80, T.mic); lab('AIR ONLY', d3([1.9, 9, 0.9]), 120, -50, T.mic + 0.5, T.gone, {color: BLUE}); lab('BASS', d3([-1.8, 7.2, 0.9]), -120, 40, T.mic + 0.6, T.gone + 0.4, {color: AMBER});
      if (t < T.left) return look(d3([3, 4 + 0.8 * k(T.now, T.left), 34]), d3([0.3, 4.0, 0.8]), 26);
      return look(d3([0.6, 9.5, 24 - 2 * k(T.left, T.tryIt)]), d3([0, 7.0, 0.6]), 30);
    }
    if (t < T.so2) { note(); lab('FINGER', s3([1.9, 13.2, 1.0]), 140, -40, T.plug + 0.2); lab('BONE ONLY', s3([CO[0] - 2.4, CO[1] - 2.2, 0.4]), -130, 60, T.boom - 0.1, 1e9, {color: AMBER}); return front(s3([0.4, 2 - 1.5 * k(T.plug, T.boom + 1), 0]), 90, 20, 0.1 * (t - T.plug)); }
    lab('WHAT THEY HEAR', h3([12.5, 3, 0]), 0, -160, T.heard - 0.3, 1e9, {color: BLUE});
    return look(h3([mix(7, 8, k(T.so2, VOICE.total)), 3, mix(60, 66, k(T.so2, VOICE.total))]), h3([8, -2.5, 0]), 34);
  };
  return {scene, update, labels: () => labels, look: true};
};

export const Voice: React.FC<{blur: number}> = ({blur}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig();
  return <AbsoluteFill style={{background: '#000'}}><Stage t={frame / fps} fps={fps} width={width} height={height} build={build} blur={blur} /></AbsoluteFill>;
};
