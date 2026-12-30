import React, {useLayoutEffect, useRef, useState} from 'react';
import {continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone as cloneRig} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {mix, rng, smooth, TAU} from '../engine/surfaces';
import {finish} from '../sheriff/look';
import {AO} from '../sheriff/Sheriff';
import {canvasTex, planks, wallpaper} from '../sheriff/house';

/** Horror test scene (2026-12-29): a man at his front door, then what he sees through the peephole. Metres, y up.
 * The door is the plane z = 0: the hallway is z > 0, the porch and street are z < 0. Method studied in research/simulando-fatos-study.md. */
export const PEEP = {fps: 30, seconds: 6.4, CUT: 1.7, STEPS: [2.9], FACE: [3.9, 4.9]}; // the street lamp blinks at each STEP and the thing is closer when it comes back

type Rig = {scene: THREE.Group; clip: THREE.AnimationClip};
const loadRig = (m: string): Promise<Rig> => new GLTFLoader().loadAsync(staticFile(`sheriff/assets/moves_mh/${m}.glb`)).then((g) => ({scene: g.scene as unknown as THREE.Group, clip: g.animations.find((a) => /Rig$/.test(a.name)) ?? g.animations[0]}));
let cache: Promise<{turn: Rig; sneak: Rig}> | null = null;
const load = () => (cache ??= Promise.all([loadRig('turn'), loadRig('sneak')]).then(([turn, sneak]) => ({turn, sneak})));

/** The MakeHuman man (blender/mh_man.py) on a recorded move. `each` restyles every part by its material name. */
const body = (R: Rig, each: (mesh: THREE.SkinnedMesh, name: string) => void) => {
  const o = cloneRig(R.scene) as THREE.Group, mixer = new THREE.AnimationMixer(o); mixer.clipAction(R.clip).play();
  o.traverse((c: any) => { if (!c.isMesh) return; c.material = c.material.clone(); c.material.metalness = 0; c.castShadow = c.receiveShadow = true; c.frustumCulled = false; c.material.transparent = false; c.material.depthWrite = true; // the export marks every material see-through, which lets the inside of the head show through the face
    if (/short02|eyebrow|eyelash|high-poly/.test(c.material.name)) { c.material.alphaTest = 0.25; c.material.side = THREE.DoubleSide; } if (/eyelash/.test(c.material.name)) c.material.alphaTest = 0.6; if (/eyebrow/.test(c.material.name)) c.material.emissive = new THREE.Color('#140d08'); each(c, c.material.name); });
  let skin: THREE.Material | null = null; o.traverse((c: any) => { if (c.isMesh && /body/.test(c.material.name)) skin = c.material; }); o.traverse((c: any) => { if (c.isMesh && skin && /lips|fingernails|ears/.test(c.material.name)) c.material = skin; });
  return {o, mixer, bone: (n: string) => o.getObjectByName(n)!};
};

/** The thing outside: the same human skeleton with the wrong proportions. Arms to the knees, bent forward, head pushed out;
 * black all over except a pale, featureless head; eyes that catch the light; rags and hair hanging off it.
 * Posed once from the sneak clip at `clipT` and never run through the mixer again, so the bone changes cannot pile up. */
export const creature = (R: Rig, clipT: number, seed: number, lean = 0, dark = 0.012, bend = 1, long = true) => {
  const r = rng(seed), g = new THREE.Group();
  const B = body(R, (m, name) => {
    if (/short02|eyebrow|eyelash/.test(name)) { m.visible = false; return; }
    if (/high-poly/.test(name)) { m.material = new THREE.MeshBasicMaterial({color: new THREE.Color('#dfe8ff').multiplyScalar(3)}); m.castShadow = false; return; } // eyes: two points of light
    const mat = m.material as THREE.MeshStandardMaterial; mat.map = null; mat.normalMap = null; mat.roughness = 0.9; mat.color.set('#ffffff');
    if (/uniform|shoes/.test(name)) { mat.color.setScalar(dark); return; }
    if (!/body/.test(name)) return;
    const geo = (m.geometry = m.geometry.clone()), p = geo.attributes.position, col = new Float32Array(p.count * 3); geo.computeBoundingBox();
    const s = geo.boundingBox!.getSize(new THREE.Vector3()), up = s.y > s.z ? 'getY' : 'getZ', lo = up === 'getY' ? geo.boundingBox!.min.y : geo.boundingBox!.min.z, H = Math.max(s.y, s.z);
    for (let i = 0; i < p.count; i++) { const k = smooth(0.845, 0.885, (p[up](i) - lo) / H), v = mix(dark, 0.62, k); col.set([v, v * 0.98, v * 0.95], i * 3); } // black body, pale head, the neck fading between
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); mat.vertexColors = true;
  });
  B.mixer.setTime(clipT);
  const turn = (n: string, x: number, y = 0, z = 0) => { const b = B.bone(n); b.rotateX(x); b.rotateY(y); b.rotateZ(z); };
  if (long) for (const s of ['l', 'r']) { B.bone(`upperarm_${s}`).scale.set(0.85, 1.25, 0.85); B.bone(`lowerarm_${s}`).scale.set(1, 1.15, 1); B.bone(`hand_${s}`).scale.set(1.5, 0.9, 1.5); } // the hand's scale undoes the arm's and leaves it a quarter bigger
  turn('spine_01', bend * (0.18 + lean * 0.3)); turn('spine_02', bend * (0.26 + lean * 0.3)); turn('spine_03', bend * 0.24); turn('neck_01', bend * 0.3); turn('head', bend * (-0.85 - lean * 0.2), 0, bend * 0.16);
  B.o.scale.set(1.08, 1.2, 1.08); g.add(B.o); g.updateMatrixWorld(true);
  const foot = Math.min(...['ball_l', 'ball_r', 'foot_l', 'foot_r'].map((n) => B.bone(n).getWorldPosition(new THREE.Vector3()).y)); B.o.position.y -= foot - 0.03;
  const hips = B.bone('pelvis').getWorldPosition(new THREE.Vector3()); B.o.position.x -= hips.x; B.o.position.z -= hips.z; g.updateMatrixWorld(true);
  // rags and hair: ragged strips hanging straight down from the arms, back and head
  const rag = new THREE.MeshStandardMaterial({color: '#030304', roughness: 1, side: THREE.DoubleSide}), at = (n: string) => B.bone(n).getWorldPosition(new THREE.Vector3());
  const strip = (from: THREE.Vector3, len: number, w: number) => { const geo = new THREE.PlaneGeometry(w, len, 1, 5), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.5 - p.getY(i) / len; p.setX(i, p.getX(i) * (1 - 0.75 * k) + (r() - 0.5) * w * 0.5 * k); p.setZ(i, (r() - 0.5) * 0.03 * k); } geo.translate(0, -len / 2, 0); const m = new THREE.Mesh(geo, rag); m.position.copy(from); m.rotation.set((r() - 0.5) * 0.25, r() * TAU, (r() - 0.5) * 0.25); m.castShadow = true; g.add(m); };
  for (const s of ['l', 'r']) for (let i = 0; i < 7; i++) strip(at(`upperarm_${s}`).lerp(at(`hand_${s}`), r()), 0.12 + r() * 0.3, 0.03 + r() * 0.05);
  for (let i = 0; i < 10; i++) strip(at('spine_03').lerp(at('pelvis'), r()).add(new THREE.Vector3((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.18)), 0.25 + r() * 0.4, 0.04 + r() * 0.07);
  const head = at('head'), hq = B.bone('head').getWorldQuaternion(new THREE.Quaternion());
  for (let i = 0; i < 26; i++) { const a = (0.2 + 0.6 * r()) * Math.PI, side = r() < 0.5 ? -1 : 1, off = new THREE.Vector3(Math.sin(a) * 0.1 * side, 0.15 + r() * 0.07, -Math.cos(a) * 0.1 - 0.02).applyQuaternion(hq); strip(head.clone().add(off), 0.2 + r() * 0.3, 0.02 + r() * 0.025); } // hair down the sides and back, never over the face
  const h0 = B.bone('head').quaternion.clone(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  return {g, tick: (t: number) => { B.bone('head').quaternion.copy(h0).multiply(q.setFromAxisAngle(Z, 0.1 * Math.sin(t * 1.1 + seed))); g.rotation.z = 0.012 * Math.sin(t * 0.9 + seed); }};
};

const noise = (base: string, a: string, b: string, n = 9000, size = 256) => canvasTex(size, size, (x) => { x.fillStyle = base; x.fillRect(0, 0, size, size); for (let i = 0; i < n; i++) { x.fillStyle = Math.random() < 0.5 ? a : b; x.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 2, 1 + Math.random() * 3); } });

const world = (A: {turn: Rig; sneak: Rig}, debug?: 'man' | 'poses') => {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#020304'); scene.fog = new THREE.FogExp2('#06080d', 0.03);
  const inside = new THREE.Group(), outside = new THREE.Group(); scene.add(inside, outside);
  const std = (color: string, roughness = 0.8, p: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({color, roughness, ...p});
  const put = (to: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const box = (to: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => put(to, new THREE.BoxGeometry(w, h, d), m, x, y, z);

  // ---- the hallway (z > 0): 1.3 m wide, 5.4 m long, the front door at its end
  const HW = 1.3, HH = 2.5, wp = wallpaper(); wp.repeat.set(4, 2);
  const shell = put(inside, new THREE.BoxGeometry(HW, HH, 5.4), std('#8f8672', 0.92, {map: wp, side: THREE.BackSide}), 0, HH / 2, 2.7); shell.castShadow = false;
  const fl = planks(); fl.repeat.set(1, 4); fl.rotation = Math.PI / 2; put(inside, new THREE.PlaneGeometry(HW, 5.4).rotateX(-Math.PI / 2), std('#6b5846', 0.45, {map: fl}), 0, 0.002, 2.7);
  const green = std('#2f3a2c', 0.7), trimM = std('#b9b3a2', 0.55), dark = std('#2a1a10', 0.5), brass = std('#a98a4a', 0.3, {metalness: 0.9});
  for (const s of [-1, 1]) { box(inside, 0.02, 0.95, 5.4, s * (HW / 2 - 0.01), 0.475, 2.7, green); box(inside, 0.04, 0.05, 5.4, s * (HW / 2 - 0.02), 0.97, 2.7, trimM); box(inside, 0.03, 0.1, 5.4, s * (HW / 2 - 0.015), 0.05, 2.7, trimM); }
  // the door: four raised panels, a knob, a chain, the peephole
  const door = new THREE.Group(); door.position.set(0, 0, 0.03); inside.add(door);
  box(door, 0.92, 2.06, 0.05, 0, 1.03, 0, std('#3a2414', 0.45));
  for (const [x, y, h] of [[-0.21, 1.5, 0.78], [0.21, 1.5, 0.78], [-0.21, 0.55, 0.72], [0.21, 0.55, 0.72]]) { box(door, 0.33, h, 0.02, x, y, 0.03, std('#45290f', 0.4)); box(door, 0.25, h - 0.08, 0.02, x, y, 0.04, std('#3a2414', 0.45)); }
  for (const s of [-1, 1]) box(inside, 0.09, 2.12, 0.05, s * 0.505, 1.06, 0.045, trimM); box(inside, 1.1, 0.09, 0.05, 0, 2.105, 0.045, trimM);
  put(door, new THREE.SphereGeometry(0.032, 20, 14), brass, 0.36, 1.0, 0.085); put(door, new THREE.CylinderGeometry(0.014, 0.014, 0.05, 12).rotateX(Math.PI / 2), brass, 0.36, 1.0, 0.05);
  put(door, new THREE.TorusGeometry(0.017, 0.006, 8, 20), brass, 0, 1.5, 0.028); put(door, new THREE.CircleGeometry(0.013, 16), new THREE.MeshBasicMaterial({color: '#0b0d12'}), 0, 1.5, 0.03);
  box(door, 0.09, 0.035, 0.02, 0.38, 1.3, 0.03, brass); box(inside, 0.07, 0.035, 0.03, 0.5, 1.3, 0.06, brass);
  // a side table with a lamp, pictures, a coat on a hook, a runner
  box(inside, 0.3, 0.03, 0.7, -0.48, 0.72, 2.25, dark); for (const z of [1.95, 2.55]) for (const x of [-0.6, -0.36]) box(inside, 0.03, 0.72, 0.03, x, 0.36, z, dark);
  put(inside, new THREE.CylinderGeometry(0.05, 0.07, 0.04, 16), brass, -0.48, 0.755, 2.25); put(inside, new THREE.CylinderGeometry(0.008, 0.008, 0.26, 8), brass, -0.48, 0.88, 2.25);
  const shade = put(inside, new THREE.CylinderGeometry(0.075, 0.13, 0.17, 24, 1, true), std('#e6cfa2', 0.9, {emissive: '#ffb060', emissiveIntensity: 2.2, side: THREE.DoubleSide}), -0.48, 1.07, 2.25); shade.castShadow = false;
  const lamp = new THREE.PointLight('#ffae62', 6, 7, 2); lamp.position.set(-0.46, 1.06, 2.25); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.002; lamp.shadow.normalBias = 0.03; inside.add(lamp);
  const pr = rng(5); for (const [z, y, w, h] of [[1.25, 1.62, 0.3, 0.4], [2.0, 1.55, 0.42, 0.32], [2.85, 1.66, 0.28, 0.36], [3.7, 1.58, 0.36, 0.46]]) { box(inside, 0.025, h, w, HW / 2 - 0.02, y, z, dark).rotation.z = (pr() - 0.5) * 0.03; box(inside, 0.005, h - 0.08, w - 0.08, HW / 2 - 0.034, y, z, std(['#59645f', '#6f6250', '#4f5562', '#72685a'][Math.floor(pr() * 4)], 0.3)); }
  put(inside, new THREE.CapsuleGeometry(0.14, 0.75, 6, 14), std('#1d2228', 0.95), -HW / 2 + 0.13, 1.25, 0.85).scale.set(0.6, 1, 1); box(inside, 0.03, 0.03, 0.06, -HW / 2 + 0.03, 1.78, 0.85, brass);
  put(inside, new THREE.PlaneGeometry(0.8, 3.6).rotateX(-Math.PI / 2), std('#4a2a26', 1, {map: noise('#5b3530', 'rgba(20,10,10,.35)', 'rgba(160,120,90,.12)')}), 0, 0.006, 2.3).castShadow = false;
  inside.add(new THREE.HemisphereLight('#3a4460', '#1a120c', 0.05));

  // the man: at the door with his eye to the viewer, seen from behind, then one cut to his face
  const M = body(A.turn, (m, name) => { const mat = m.material as THREE.MeshStandardMaterial; mat.roughness = 0.6; if (/uniform/.test(name)) { mat.map = null; mat.color.set('#2b2f36'); mat.roughness = 0.9; } });
  // posed by hand from the rest pose (arms straight out, facing +z): none of the recorded clips has a plain stand, and their hands hang turned out
  { M.o.updateMatrixWorld(true); const Q = () => new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
    const wr = (n: string, ax: THREE.Vector3, deg: number) => { const b = M.bone(n); if (!b) return; const pq = b.parent!.getWorldQuaternion(Q()), wq = b.getWorldQuaternion(Q()); b.quaternion.copy(pq.invert().multiply(Q().setFromAxisAngle(ax, deg * Math.PI / 180)).multiply(wq)); b.updateMatrixWorld(true); };
    wr('spine_01', X, 5); wr('spine_02', X, 4); wr('neck_01', X, 5);
    const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize(), at = (n: string) => M.bone(n).getWorldPosition(new THREE.Vector3());
    const wq = (n: string, q: THREE.Quaternion) => { const b = M.bone(n), pq = b.parent!.getWorldQuaternion(Q()), w = b.getWorldQuaternion(Q()); b.quaternion.copy(pq.invert().multiply(q).multiply(w)); b.updateMatrixWorld(true); };
    const aim = (n: string, child: string, to: THREE.Vector3) => wq(n, Q().setFromUnitVectors(at(child).sub(at(n)).normalize(), to)); // point the bone at a direction, whatever its rest pose was
    for (const [s, k] of [['l', 1], ['r', -1]] as [string, number][]) {
      wr(`clavicle_${s}`, Z, -5 * k); wr(`thigh_${s}`, Z, -3 * k); aim(`upperarm_${s}`, `lowerarm_${s}`, V(0.11 * k, -1, 0.0)); aim(`lowerarm_${s}`, `hand_${s}`, V(0.07 * k, -1, 0.17)); aim(`hand_${s}`, `middle_01_${s}`, V(0.02 * k, -1, 0.2));
      const ax = at(`hand_${s}`).sub(at(`lowerarm_${s}`)).normalize(), perp = (v: THREE.Vector3) => v.addScaledVector(ax, -v.dot(ax)).normalize(), th = perp(at(`thumb_01_${s}`).sub(at(`hand_${s}`))), want = perp(V(-0.35 * k, 0, 1));
      wq(`lowerarm_${s}`, Q().setFromAxisAngle(ax, Math.atan2(th.clone().cross(want).dot(ax), th.dot(want)))); // roll the forearm until the thumb leads: palm to the thigh
      for (const f of ['index', 'middle', 'ring', 'pinky']) [10, 14, 10].forEach((d, j) => wr(`${f}_0${j + 1}_${s}`, Z, -d * k)); } }
  M.o.position.set(0.02, 0, 0.45); M.o.rotation.y = Math.PI; inside.add(M.o); // the end of the 'turn' clip stands facing -z with the arms down: toward the door
  const camA = new THREE.PerspectiveCamera(38, 9 / 16, 0.05, 60);

  // ---- outside (z < 0): porch, front path, picket fence, a street lamp, the houses opposite
  const G = -0.42, white = std('#b9b5a8', 0.7), pb = planks(); pb.repeat.set(3, 1.5);
  put(outside, new THREE.PlaneGeometry(4.6, 2.3).rotateX(-Math.PI / 2), std('#57534c', 0.7, {map: pb}), 0, 0, -1.15); box(outside, 4.6, 0.4, 2.3, 0, -0.21, -1.15, std('#3b3833', 0.9));
  box(outside, 4.9, 0.14, 2.7, 0, 2.72, -1.2, std('#77736a', 0.8)); box(outside, 4.7, 0.22, 0.12, 0, 2.55, -2.2, white);
  for (const s of [-1, 1]) { box(outside, 0.14, 2.65, 0.14, s * 2.15, 1.32, -2.2, white); box(outside, 1.42, 0.06, 0.08, s * 1.4, 0.95, -2.2, white); box(outside, 1.42, 0.05, 0.06, s * 1.4, 0.12, -2.2, white); box(outside, 0.11, 1.02, 0.11, s * 0.66, 0.5, -2.2, white); for (let i = 0; i < 9; i++) box(outside, 0.045, 0.8, 0.045, s * (0.8 + i * 0.15), 0.53, -2.2, white); }
  for (let i = 0; i < 2; i++) box(outside, 1.3, 0.2, 0.34, 0, -0.1 - i * 0.2, -2.47 - i * 0.34, std('#5a564e', 0.8));
  const lawn = noise('#131c0f', 'rgba(60,90,40,.5)', 'rgba(0,0,0,.5)', 14000); lawn.repeat.set(24, 16);
  put(outside, new THREE.PlaneGeometry(70, 48).rotateX(-Math.PI / 2), std('#70806a', 1, {map: lawn}), 0, G, -24).castShadow = false;
  const sr = rng(11), stone = std('#8b8474', 0.85, {map: noise('#9a9282', 'rgba(60,55,45,.35)', 'rgba(220,210,190,.2)', 3000, 128)});
  for (let z = -3.4; z > -12.4; z -= 0.86) for (const s of [-1, 1]) { const w = 0.5 + sr() * 0.12; box(outside, w, 0.05, 0.72 + sr() * 0.08, s * (0.29 + sr() * 0.03), G + 0.02, z + (sr() - 0.5) * 0.08, stone).rotation.y = (sr() - 0.5) * 0.08; }
  const picket = new THREE.BoxGeometry(0.075, 0.9, 0.02), pm = new THREE.InstancedMesh(picket, white, 320), m4 = new THREE.Matrix4(); let n = 0;
  for (let x = -24; x < 24; x += 0.15) if (Math.abs(x) > 0.75) { m4.makeTranslation(x, G + 0.47, -12.8); pm.setMatrixAt(n++, m4); } pm.count = n; pm.castShadow = pm.receiveShadow = true; outside.add(pm);
  for (const s of [-1, 1]) { box(outside, 23.2, 0.05, 0.03, s * 12.35, G + 0.72, -12.83, white); box(outside, 23.2, 0.05, 0.03, s * 12.35, G + 0.28, -12.83, white); box(outside, 0.11, 1.05, 0.11, s * 0.75, G + 0.52, -12.8, white); }
  put(outside, new THREE.PlaneGeometry(70, 2).rotateX(-Math.PI / 2), std('#57554f', 0.9), 0, G + 0.01, -14); put(outside, new THREE.PlaneGeometry(70, 9).rotateX(-Math.PI / 2), std('#0d0e10', 0.75), 0, G + 0.005, -19.5);
  // the street lamp: the only light out there
  const LX = -1.5, LZ = -13.7, metal = std('#111214', 0.5, {metalness: 0.6});
  put(outside, new THREE.CylinderGeometry(0.05, 0.075, 4.4, 12), metal, LX, G + 2.2, LZ); put(outside, new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8).rotateZ(Math.PI / 2), metal, LX + 0.42, G + 4.35, LZ); put(outside, new THREE.CylinderGeometry(0.08, 0.16, 0.14, 14), metal, LX + 0.85, G + 4.3, LZ);
  const bulbM = new THREE.MeshBasicMaterial({color: '#ffd9a0'}), bulb = put(outside, new THREE.SphereGeometry(0.07, 14, 10), bulbM, LX + 0.85, G + 4.2, LZ); bulb.castShadow = false;
  const street = new THREE.SpotLight('#ffc27a', 0, 26, 1.05, 0.9, 1.5); street.position.set(LX + 0.85, G + 4.15, LZ); street.target.position.set(LX + 0.95, G, LZ + 1.6); street.castShadow = true; street.shadow.mapSize.set(2048, 2048); street.shadow.bias = -0.0005; outside.add(street, street.target);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: canvasTex(128, 128, (x) => { const gr = x.createRadialGradient(64, 64, 2, 64, 64, 62); gr.addColorStop(0, 'rgba(255,205,140,.9)'); gr.addColorStop(0.3, 'rgba(255,180,100,.22)'); gr.addColorStop(1, 'rgba(255,170,90,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false})); halo.position.copy(bulb.position); halo.scale.setScalar(3.2); outside.add(halo);
  const porchL = new THREE.PointLight('#ffb878', 1.3, 6, 2); porchL.position.set(0.5, 2.45, -1.5); porchL.castShadow = true; porchL.shadow.mapSize.set(1024, 1024); porchL.shadow.bias = -0.002; outside.add(porchL); // the porch bulb: dim, from above, so its face is lit and its eye sockets are not
  const moon = new THREE.DirectionalLight('#6f86c0', 0.16); moon.position.set(8, 14, -6); outside.add(moon, new THREE.HemisphereLight('#2b3550', '#0b0d0a', 0.09));
  // the houses opposite, one window lit; bare trees; the sky
  const houseM = std('#0e1015', 1), roofM = std('#08090c', 1);
  for (const [x, w, h, lit] of [[-13, 9, 4.2, 0], [1.5, 10, 4.8, 1], [15, 8.5, 4.0, 0]] as const) {
    box(outside, w, h, 7, x, G + h / 2, -31, houseM); const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.4, 0); sh.lineTo(w / 2 + 0.4, 0); sh.lineTo(0, 2.6); sh.closePath();
    put(outside, new THREE.ExtrudeGeometry(sh, {depth: 7.6, bevelEnabled: false}), roofM, x, G + h, -34.8); box(outside, 0.7, 1.5, 0.7, x + w * 0.28, G + h + 1.6, -31, roofM);
    if (lit) { const win = put(outside, new THREE.PlaneGeometry(1.3, 1.5), new THREE.MeshBasicMaterial({color: new THREE.Color('#ffc977').multiplyScalar(1.6), fog: false}), x + 2.2, G + 2.1, -27.45); win.castShadow = false; box(outside, 0.06, 1.5, 0.03, x + 2.2, G + 2.1, -27.43, roofM); box(outside, 1.3, 0.06, 0.03, x + 2.2, G + 2.1, -27.43, roofM); }
  }
  const tr = rng(3), twig = std('#07080a', 1), branch = (to: THREE.Object3D, len: number, rad: number, depth: number) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.6, rad, len, 6).translate(0, len / 2, 0), twig); to.add(b); if (depth) for (let i = 0; i < 3; i++) { const c = branch(b, len * (0.55 + tr() * 0.2), rad * 0.55, depth - 1); c.position.y = len * (0.55 + tr() * 0.45); c.rotation.set((tr() - 0.5) * 1.6, tr() * TAU, (tr() - 0.5) * 1.6); } return b; };
  for (const [x, z, s] of [[-7.5, -15.5, 1.1], [7, -16.5, 1.25], [-17, -24, 1.5], [19, -22, 1.3], [5.5, -9, 0.7]]) { const t = branch(outside, 2.6 * s, 0.16 * s, 4); t.position.set(x, G, z); }
  const skyT = canvasTex(8, 256, (x) => { const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#04060c'); gr.addColorStop(0.55, '#0c1220'); gr.addColorStop(0.8, '#1a2030'); gr.addColorStop(1, '#232632'); x.fillStyle = gr; x.fillRect(0, 0, 8, 256); });
  const sky = put(outside, new THREE.PlaneGeometry(240, 70), new THREE.MeshBasicMaterial({map: skyT, fog: false}), 0, 28, -60); sky.castShadow = false;

  // the thing, three times: at the lamp, on the path, at the top of the steps
  const spots: [number, number, number, number, number][] = [[-0.45, G, -11.6, 1.2, 0], [0.12, G, -6.4, 2.3, 0.3], [0.28, 0, -1.75, 1.2, 0.15]];
  const things = (debug === 'poses' ? [1.2, 1.2, 3.4].map((ct, i) => [-1.5 + i * 1.5, G, -5, ct, i > 1 ? 1 : 0] as [number, number, number, number, number]) : spots).map(([x, y, z, ct, lean], i) => { const c = debug ? creature(A.sneak, 2.3, 7, 0, 0.2, [0, 1, -1][i], true) : creature(A.sneak, ct, 7 + i, lean); c.g.position.set(x, y, z); if (debug) c.g.rotation.y = 0.5; outside.add(c.g); return c; });
  const camB = new THREE.PerspectiveCamera(debug === 'poses' ? 42 : 129, 9 / 16, 0.05, 300); camB.position.set(0, 1.5, -0.12); camB.lookAt(0, 1.32, -10);
  if (debug) scene.add(new THREE.AmbientLight('#ffffff', 1.6));

  const fill = new THREE.PointLight('#8ea2c8', 0.3, 2, 2); fill.position.set(0.02, 1.62, 0.06); inside.add(fill); // street light through the viewer, only in the reaction cut
  const tick = (t: number) => {
    const face = !debug && t >= PEEP.FACE[0] && t < PEEP.FACE[1], A1 = debug === 'man' || (!debug && t < PEEP.CUT) || face; inside.visible = A1; outside.visible = !A1; fill.visible = face;
    if (A1) {
      M.o.position.z = face ? 0.98 + 0.05 * smooth(PEEP.FACE[0], PEEP.FACE[1], t) : 0.45; // cheat: he stands further back for the reaction cut, so the camera fits between him and the door if (debug) M.o.rotation.y = t * Math.PI * 0.4; M.o.updateMatrixWorld(true);
      const u = smooth(0, PEEP.CUT, t); camA.position.set(0.3 + 0.006 * Math.sin(t * 1.7), 1.52 + 0.004 * Math.sin(t * 2.3), debug ? 3.3 : mix(2.75, 2.35, u)); const hd = M.bone('head').getWorldPosition(new THREE.Vector3());  camA.lookAt(debug ? new THREE.Vector3(0.02, 1.0, 0.5) : hd.clone().setY(hd.y - 0.08));
      if (face) { const q = M.bone('head').getWorldQuaternion(new THREE.Quaternion()), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(q), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q), eye = hd.clone().addScaledVector(up, 0.05); camA.position.copy(eye).addScaledVector(fwd, mix(0.66, 0.6, smooth(PEEP.FACE[0], PEEP.FACE[1], t))).addScaledVector(up, -0.06); camA.position.x += 0.06; camA.lookAt(eye); fill.position.copy(eye).addScaledVector(fwd, 0.5).addScaledVector(up, -0.3); } // lit from below, as if by the gap under the door // the reaction cut: from the door, just under his eye line
      lamp.intensity = 6 * (1 + 0.03 * Math.sin(t * 23) * Math.sin(t * 7));
    } else {
      const s = PEEP.STEPS, off = s.some((k) => t > k - 0.09 && t < k + 0.07) || s.some((k) => t > k - 0.3 && t < k - 0.26), on = off ? 0.02 : 1, step = debug ? -1 : t < s[0] ? 0 : t < PEEP.FACE[1] ? 1 : 2;
      street.intensity = 420 * on; bulbM.color.set('#ffd9a0').multiplyScalar(on * 3); halo.material.opacity = on;
      things.forEach((c, i) => { c.g.visible = debug === 'poses' || i === step; c.tick(t); });
      if (!debug) { camB.position.set(0.004 * Math.sin(t * 1.3), 1.5 + 0.003 * Math.sin(t * 1.9), -0.12); camB.lookAt(0, 1.3, -10); } else { camB.position.set(0, 1.1, 0.4); camB.lookAt(0, 0.7, -5); }
    }
    return A1;
  };
  return {scene, camA, camB, tick};
};

/** The door viewer: everything the lens sees squeezed into one circle on black, bulging in the middle, dark at the rim. */
const peep = {
  uniforms: {tDiffuse: {value: null}, on: {value: 0}, aspect: {value: 9 / 16}, c: {value: new THREE.Vector2(0.5, 0.6)}, R: {value: 0.44}},
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float on,aspect,R;uniform vec2 c;varying vec2 vUv;
  vec3 at(vec2 d,float r,float k){float s=r*(.6+.4*r*r)*k;vec2 q=.5+normalize(d+1e-6)*s*.5;return texture2D(tDiffuse,vec2(q.x,.5+(q.y-.5)*aspect)).rgb;}
  void main(){if(on<.5){gl_FragColor=texture2D(tDiffuse,vUv);return;}
    vec2 d=vec2(vUv.x-c.x,(vUv.y-c.y)/aspect)/R;float r=length(d);
    vec3 col=vec3(at(d,r,1.012).r,at(d,r,1.).g,at(d,r,.988).b);
    col*=smoothstep(1.,.5,r)*.9+.1;col*=1.-smoothstep(.985,1.,r);
    float ring=smoothstep(.985,1.,r)*(1.-smoothstep(1.03,1.045,r));col+=vec3(.05,.04,.025)*ring*(.6+.4*d.y);
    gl_FragColor=vec4(col,1.);}`,
};

const boot = (A: {turn: Rig; sneak: Rig}, w: number, h: number, debug?: 'man' | 'poses') => {
  const r = new THREE.WebGLRenderer({antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  r.setPixelRatio(1); r.setSize(w, h, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
  const W = world(A, debug); for (const c of [W.camA, W.camB]) { c.aspect = w / h; c.updateProjectionMatrix(); }
  const fx = new EffectComposer(r, new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, samples: 4}));
  const rp = new RenderPass(W.scene, W.camA), ao = new AO(W.scene, W.camA, w, h); ao.updateGtaoMaterial({radius: 0.4, distanceExponent: 1.5, thickness: 1.5, scale: 1.2, samples: 16});
  const fin = new ShaderPass(finish), hole = new ShaderPass(peep); fin.uniforms.aspect.value = hole.uniforms.aspect.value = w / h;
  fx.addPass(rp); fx.addPass(ao); fx.addPass(new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.55, 0.6, 0.85)); fx.addPass(new OutputPass()); fx.addPass(fin); fx.addPass(hole);
  const set = (o: Record<string, unknown>) => Object.entries(o).forEach(([k, v]) => (fin.uniforms[k].value = v));
  return {canvas: r.domElement, draw: (t: number) => {
    const A1 = W.tick(t); rp.camera = (ao as any).camera = A1 ? W.camA : W.camB; (W.scene.fog as THREE.FogExp2).density = A1 ? 0.05 : 0.03; r.toneMappingExposure = A1 ? 2.4 : 1.5;
    set(A1 ? {barrel: 0.02, split: 0.0008, sat: 0.82, vig: 0.85, grain: 0.04, tint: new THREE.Vector3(1.03, 1, 0.94)} : {barrel: 0, split: 0, sat: 0.7, vig: 0, grain: 0.05, tint: new THREE.Vector3(1.04, 1, 0.9)});
    hole.uniforms.on.value = A1 || debug ? 0 : 1; fin.uniforms.time.value = t; fx.render();
  }};
};

export const Peephole: React.FC<{debug?: 'man' | 'poses'}> = ({debug}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig(), ref = useRef<HTMLCanvasElement>(null), gl = useRef<ReturnType<typeof boot> | null>(null);
  const [A, setA] = useState<Awaited<ReturnType<typeof load>> | null>(null), [handle] = useState(() => delayRender('horror assets', {timeoutInMilliseconds: 200000}));
  useLayoutEffect(() => { load().then(setA).catch((e) => { console.error(e); throw e; }); }, []);
  useLayoutEffect(() => {
    if (!A) return;
    gl.current ??= boot(A, width, height, debug);
    gl.current.draw(frame / fps); ref.current!.getContext('2d')!.drawImage(gl.current.canvas, 0, 0);
    continueRender(handle);
  }, [A, frame]);
  return <canvas ref={ref} width={width} height={height} style={{width, height, display: 'block'}} />;
};
