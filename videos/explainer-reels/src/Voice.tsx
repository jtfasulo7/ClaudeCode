import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import data from '../public/voice/words.json';
import {Stage, type Shot, type World} from './engine/Stage';
import {clamp, mix, rng, smooth, TAU} from './engine/surfaces';
import {Build, circle, copies, put, sweep, type V3} from './engine/kit';
import {at, type Word} from './timing';

/** Why your voice sounds wrong on a recording. A head in profile (facing +x, left ear toward the camera at +z), its
 * ear cut open, a phone on the table in front of it. Blue = sound through the air, amber = sound through the bone.
 * Every moment is read from the narration, so a new voice take re-times the film by itself. Units: about 2 cm. */
const words: Word[] = data;
const w = (s: string, n = 0) => at(words, s, n);
const T = {
  fake: w('fake'), when: w('when'), mouth: w('mouth'), ear: w('ear'), down: w('down'), canal: w('canal'), drum: w('eardrum'), bones: w('bones'), coch: w('cochlea'), hears: w('hears'),
  but: w('but'), vocal: w('vocal'), skull: w('skull'), coch2: w('cochlea', 1), air: w('air', 1), picky: w('picky'), so: w('so'), now: w('now'), mic: w('microphone'), gone: w('gone'),
  gone2: w('gone', 1), thinner: w('thinner'), stranger: w('stranger'), tryIt: w('try'), plug: w('plug'), boom: w('boom'), so2: w('so', 1), heard: w('heard'), end: words[words.length - 1].e,
};
export const VOICE = {total: T.end + 1.6};

const EAR: V3 = [-0.6, 0.1, 3.95], DRUM: V3 = [-0.4, 0.2, 2.6], COCH: V3 = [0.15, 0.25, 1.75], LARYNX: V3 = [1.1, -6.6, 0], MOUTH: V3 = [4.5, -2.7, 0.4];
const PHONE: V3 = [11, -9.3, 1.6], MIC: V3 = [10.8, -10.9, 1.9], SLAB: V3 = [0, 0, -400];
const v = (p: V3) => new THREE.Vector3(...p);
const smoothPath = (pts: V3[], n = 160) => new THREE.CatmullRomCurve3(pts.map(v), false, 'centripetal').getSpacedPoints(n);

/** Glowing tube of sound: pulses travel along it. `f` sets how close the pulses are, so bass reads as wide slow swells. */
const pulse = (color: string, f: number, speed: number) => new THREE.ShaderMaterial({
  uniforms: {t: {value: 0}, c: {value: new THREE.Color(color)}, f: {value: f}, s: {value: speed}, k: {value: 0}}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec2 q;varying float r;void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);r=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',
  fragmentShader: 'uniform float t,f,s,k;uniform vec3 c;varying vec2 q;varying float r;void main(){float p=pow(.5+.5*sin(q.x*f-t*s),3.);gl_FragColor=vec4(c*(.35+2.2*p)*k*(.35+.65*r),1.);}',
});
/** A tube along `path` that can be drawn on up to a fraction of its length. */
const stream = (path: THREE.Vector3[], r: number, m: THREE.ShaderMaterial) => {
  const ring = circle(r, 12), g = sweep(path, ring, 0), mesh = new THREE.Mesh(g, m), full = (path.length - 1) * ring.length * 6;
  mesh.frustumCulled = false; mesh.renderOrder = 8;
  return {mesh, m, show: (k: number, upTo = 1) => { m.uniforms.k.value = k; mesh.visible = k > 0.01 && upTo > 0.005; g.setDrawRange(0, Math.floor((full * clamp(upTo)) / 72) * 72); }};
};

/** A head shaped from a sphere: cranium, brow, nose, lips, chin and jaw. */
const headGeo = (scale = 1, cap = 0) => {
  const g = cap ? new THREE.SphereGeometry(1, 120, 60, 0, TAU, 0, cap).rotateZ(0.55) : new THREE.SphereGeometry(1, 160, 120), p = g.attributes.position, q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    q.fromBufferAttribute(p, i);
    const front = Math.max(0, q.x), low = smooth(0.1, -0.7, q.y), side = q.z * q.z;
    let x = q.x * 4.3, y = q.y * 5.4 + 0.6, z = q.z * 3.9 * mix(1, 0.78, low * smooth(-0.2, 0.6, q.x));
    x += low * front * 0.6 - low * Math.max(0, -q.x) * 1.6; // the face comes forward, the back of the head tucks in over the neck
    x += 0.95 * Math.exp(-((q.y + 0.12) ** 2) / 0.012 - side / 0.008) * smooth(0.6, 0.95, q.x); // nose
    x += 0.35 * Math.exp(-((q.y - 0.28) ** 2) / 0.01 - side / 0.06) * smooth(0.5, 0.9, q.x); // brow
    x += 0.3 * Math.exp(-((q.y + 0.47) ** 2) / 0.004 - side / 0.03) * smooth(0.6, 0.95, q.x); // lips
    x += 0.35 * Math.exp(-((q.y + 0.78) ** 2) / 0.01 - side / 0.05) * smooth(0.4, 0.9, q.x); // chin
    p.setXYZ(i, x * scale, y * scale, z * scale);
  }
  g.computeVertexNormals();
  return g;
};

const build = (): World => {
  const scene = new THREE.Scene();
  const skinM = new THREE.MeshPhysicalMaterial({color: '#c99476', roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color('#ffb59a'), transparent: true, side: THREE.FrontSide});
  const boneM = new THREE.MeshPhysicalMaterial({color: '#efe1c3', roughness: 0.45, transparent: true, opacity: 0, depthWrite: false, emissive: '#ff9a3a', emissiveIntensity: 0});
  const clothM = new THREE.MeshStandardMaterial({color: '#28323f', roughness: 0.85}), tableM = new THREE.MeshStandardMaterial({color: '#6b4a33', roughness: 0.6});
  // the person: head, ear, neck, shoulders
  const head = new THREE.Mesh(headGeo(), skinM); head.castShadow = true; scene.add(head);
  const earG = new THREE.TorusGeometry(0.75, 0.28, 16, 40).scale(0.75, 1.2, 0.7); const ear = new THREE.Mesh(earG, skinM); ear.position.set(EAR[0] - 0.1, EAR[1] + 0.2, EAR[2] - 0.05); ear.castShadow = true; scene.add(ear);
  const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), skinM); lobe.position.set(EAR[0] - 0.05, EAR[1] - 0.75, EAR[2] - 0.1); scene.add(lobe);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.3, 6, 40), skinM); neck.position.set(-0.2, -7.2, 0); scene.add(neck);
  const body = new Build(2); body.box(clothM, 6, 6, 10, [-0.6, -12.4, 0], [0, 0, 0], 1.6); const torso = body.done(); scene.add(torso);
  const hair = new THREE.Mesh(headGeo(1.035, 1.15), new THREE.MeshStandardMaterial({color: '#2a1c14', roughness: 0.8, side: THREE.DoubleSide})); hair.castShadow = true; scene.add(hair);
  const eye = new THREE.Group(), eb = new Build(2); eb.add(new THREE.MeshPhysicalMaterial({color: '#f4efe8', roughness: 0.15, clearcoat: 1}), new THREE.SphereGeometry(0.42, 24, 18), [0, 0, 0]); eb.add(new THREE.MeshStandardMaterial({color: '#3b2a1c', roughness: 0.3}), new THREE.SphereGeometry(0.2, 20, 14), [0.3, 0, 0.05]); eb.box(new THREE.MeshStandardMaterial({color: '#2a1c14'}), 0.9, 0.14, 0.5, [0.05, 0.62, 0.1], [0, 0, -0.15], 0.06);
  eye.add(eb.done()); eye.position.set(3.45, 1.15, 1.55); scene.add(eye);
  const skull = new THREE.Mesh(headGeo(0.9), boneM); skull.renderOrder = 6; scene.add(skull);
  // the desk and the phone recording
  const desk = new Build(2); desk.box(tableM, 16, 0.7, 14, [12, -11.35, 1]); scene.add(desk.done());
  const phone = new THREE.Group(), pb = new Build(2);
  pb.box(new THREE.MeshPhysicalMaterial({color: '#1d2026', roughness: 0.3, metalness: 0.6}), 1.75, 3.5, 0.2, [0, 0, 0], [0, 0, 0], 0.22);
  pb.box(new THREE.MeshStandardMaterial({color: '#3a3f47'}), 1.0, 0.25, 0.9, [0, -1.85, -0.35]); phone.add(pb.done());
  const screenM = new THREE.MeshStandardMaterial({color: '#05070a', emissive: '#0d1a2a', emissiveIntensity: 1, roughness: 0.15});
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 3.3), screenM); screen.position.z = 0.105; phone.add(screen);
  const recDot = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), new THREE.MeshBasicMaterial({color: '#ff3b30'})); recDot.position.set(0, -1.1, 0.11); phone.add(recDot);
  const BARS = 30, bars = copies(new THREE.BoxGeometry(0.035, 1, 0.01), new THREE.MeshBasicMaterial({color: '#5fb4ff'}), BARS, false); phone.add(bars);
  phone.position.set(...PHONE); phone.rotation.set(-0.12, -0.55, 0); scene.add(phone);
  // inside the ear: canal, eardrum, the three bones, the cochlea
  const tissue = new THREE.MeshPhysicalMaterial({color: '#b5584e', roughness: 0.5, emissive: '#3a0d0a', emissiveIntensity: 0.4, side: THREE.DoubleSide, transparent: true, opacity: 0.55, depthWrite: false});
  const canalPath = smoothPath([[EAR[0], EAR[1], EAR[2] + 0.3], [-0.65, 0.12, 3.5], [-0.5, 0.18, 3.0], DRUM], 60);
  const canal = new THREE.Mesh(sweep(canalPath, circle(0.33, 28), 0), tissue); scene.add(canal);
  const drumM = new THREE.MeshPhysicalMaterial({color: '#e8c1a8', roughness: 0.3, transmission: 0.3, emissive: '#5a2a1a', emissiveIntensity: 0.3, side: THREE.DoubleSide});
  const drum = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.12, 40, 1, true).rotateX(-Math.PI / 2), drumM); drum.position.set(...DRUM); scene.add(drum);
  const ossM = new THREE.MeshPhysicalMaterial({color: '#f3e6cc', roughness: 0.35, emissive: '#ff9a3a', emissiveIntensity: 0});
  const hammer = new Build(2); hammer.cyl(ossM, 0.05, 0.42, [0, -0.15, 0], 'y', 12); hammer.add(ossM, new THREE.SphereGeometry(0.12, 20, 16), [0, 0.1, 0]);
  const anvil = new Build(2); anvil.add(ossM, new THREE.SphereGeometry(0.11, 20, 16), [0, 0, 0]); anvil.cyl(ossM, 0.04, 0.3, [0.06, -0.15, -0.04], 'y', 12);
  const stirrup = new Build(2); stirrup.add(ossM, new THREE.TorusGeometry(0.09, 0.022, 10, 24, Math.PI).rotateZ(Math.PI / 2), [0, 0, 0]); stirrup.box(ossM, 0.05, 0.22, 0.06, [-0.1, 0, 0]);
  const oss = [hammer.done(), anvil.done(), stirrup.done()], ossAt: V3[] = [[-0.4, 0.33, 2.5], [-0.28, 0.5, 2.32], [-0.1, 0.38, 2.12]];
  oss.forEach((o, i) => { o.position.set(...ossAt[i]); o.rotation.set(0, Math.PI / 2, i * 0.4); scene.add(o); });
  const cochM = new THREE.MeshPhysicalMaterial({color: '#e8b9a4', roughness: 0.35, emissive: '#000000', emissiveIntensity: 1});
  const spiral = Array.from({length: 160}, (_, i) => { const u = i / 159, a = u * 2.6 * TAU, r = mix(0.4, 0.07, u); return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, u * 0.5); });
  const coch = new THREE.Mesh(sweep(spiral, circle(1, 18).map(([a, b]) => [a * 0.085, b * 0.085]), 0), cochM); coch.position.set(...COCH); coch.rotation.set(0.4, -0.9, 0); scene.add(coch);
  const cochGlow = new THREE.PointLight('#ffffff', 0, 3, 2); cochGlow.position.set(...COCH); scene.add(cochGlow);
  const larM = new THREE.MeshStandardMaterial({color: '#3a1a0a', emissive: '#ff9a3a', emissiveIntensity: 0, roughness: 0.4});
  const larynx = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.22, 14, 32).rotateX(Math.PI / 2), larM); larynx.position.set(...LARYNX); scene.add(larynx);
  // the two routes the sound takes
  const airIn = stream(smoothPath([MOUTH, [6.4, -1.6, 1.8], [5.2, 0.6, 5.4], [1.4, 0.8, 6.4], [EAR[0], EAR[1], EAR[2] + 1.2], [EAR[0], EAR[1], EAR[2] + 0.3], [-0.65, 0.12, 3.5], [-0.5, 0.18, 3.0], DRUM, ossAt[0], ossAt[1], ossAt[2], COCH], 260), 0.09, pulse('#4fb0ff', 9, 9));
  const bone = stream(smoothPath([LARYNX, [1.6, -4.6, 1.2], [1.0, -2.4, 1.9], [0.5, -0.8, 2.0], COCH], 160), 0.16, pulse('#ffa040', 2.2, 4));
  const toMic = stream(smoothPath([MOUTH, [7, -4.4, 1.4], [9.5, -8.4, 1.8], MIC], 140), 0.09, pulse('#4fb0ff', 9, 9));
  scene.add(airIn.mesh, bone.mesh, toMic.mesh);
  // sound leaving the lips, and the people who hear it at the end
  const ringM = new THREE.MeshBasicMaterial({color: '#4fb0ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide});
  const rings = Array.from({length: 5}, () => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 8, 64, Math.PI * 1.2).rotateY(Math.PI / 2).rotateX(-Math.PI * 0.6), ringM.clone()); r.position.set(...MOUTH); scene.add(r); return r; });
  const others = [[17, 0, -8, 2.6], [19.5, 0, 4, -2.8]].map(([x, y, z, ry]) => { const g = new THREE.Group(), h = new THREE.Mesh(headGeo(), new THREE.MeshStandardMaterial({color: '#7d8a9a', roughness: 0.7})), n = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.3, 6, 32), h.material); n.position.set(-0.2, -7.2, 0); g.add(h, n); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); return g; });
  // the bone, cut open: why bass gets through and the high notes don't
  const slab = new THREE.Group(); slab.position.set(...SLAB); scene.add(slab);
  const sb = new Build(2), rr = rng(4); sb.box(new THREE.MeshPhysicalMaterial({color: '#e9dcc0', roughness: 0.6}), 10, 3.2, 2.4, [0, 0, 0], [0, 0, 0], 0.4);
  const poreM = new THREE.MeshStandardMaterial({color: '#a8906a', roughness: 0.9});
  for (let i = 0; i < 60; i++) sb.add(poreM, new THREE.SphereGeometry(0.1 + rr() * 0.18, 10, 8), [(rr() - 0.5) * 9.4, (rr() - 0.5) * 2.6, 1.15]);
  slab.add(sb.done());
  const wavePath = (k: number, amp: (x: number) => number) => Array.from({length: 400}, (_, i) => { const x = -9 + (i / 399) * 18; return new THREE.Vector3(x, Math.sin(x * k) * amp(x), 1.5); });
  const hi = stream(wavePath(5.5, (x) => 0.55 * (x < -5 ? 1 : Math.exp(-(x + 5) * 0.7))), 0.05, pulse('#bfe4ff', 14, 10)), lo = stream(wavePath(0.9, () => 0.9), 0.11, pulse('#ffa040', 3, 4));
  hi.mesh.position.y = 0.6; lo.mesh.position.y = -0.6; slab.add(hi.mesh, lo.mesh);
  // the finger that plugs the ear
  const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 2.6, 10, 24).rotateX(Math.PI / 2), skinM); scene.add(finger);
  const nail = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12).scale(1, 0.35, 1.3), new THREE.MeshStandardMaterial({color: '#e7b9a5', roughness: 0.3})); finger.add(nail); nail.position.set(0, 0.36, -1.1);

  const look = (from: V3, to: V3, fov: number, extra: Partial<Shot> = {}): Shot => {
    const d = [from[0] - to[0], from[1] - to[1], from[2] - to[2]], D = Math.hypot(...d);
    return {at: to, dist: D, az: (Math.atan2(d[0], d[2]) * 180) / Math.PI, el: (Math.asin(d[1] / D) * 180) / Math.PI, fov, fog: '#0c1118', haze: 0.04, env: 0.9, ...extra};
  };
  const lerp3 = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

  const update = (t: number): Shot => {
    const k = (a: number, b: number) => smooth(a, b, t);
    for (const s of [airIn, bone, toMic, hi, lo]) s.m.uniforms.t.value = t;
    // what is shown, moment by moment
    const inside = k(T.down, T.canal + 0.4) * (1 - k(T.now - 0.3, T.now + 0.3)), plugged = k(T.plug, T.plug + 0.6) * (1 - k(T.so2, T.so2 + 0.5));
    skinM.opacity = mix(1, 0.14, Math.max(inside, plugged * 0.75)); skinM.depthWrite = skinM.opacity > 0.98; head.renderOrder = ear.renderOrder = 7;
    boneM.opacity = 0.28 * k(T.but, T.vocal) * (1 - k(T.picky - 0.2, T.picky)) + 0.28 * plugged; boneM.emissiveIntensity = 0.5 * k(T.skull, T.skull + 0.6) * (1 - k(T.picky - 0.2, T.picky)) + plugged * 0.8 * (0.6 + 0.4 * Math.sin(t * 6));
    const innerOn = Math.max(inside, plugged); for (const o of [canal, drum, coch, ...oss]) o.visible = innerOn > 0.02 || (t > T.but && t < T.picky);
    tissue.opacity = 0.55 * Math.max(innerOn, k(T.but, T.vocal) * (1 - k(T.picky - 0.2, T.picky)));
    const airGo = k(T.when, T.drum + 0.3), airDim = 1 - 0.75 * k(T.air - 0.2, T.air + 0.4);
    airIn.show(t < T.picky ? airDim : t > T.so && t < T.now ? 1 : 0, t < T.picky ? airGo * 1 : 1);
    bone.show(t > T.vocal && t < T.picky ? 1 : t > T.so && t < T.now + 1.2 ? 1 - k(T.gone - 0.2, T.gone + 0.4) * (t > T.now ? 1 : 0) : t > T.plug && t < T.so2 + 0.5 ? (1.4 + 0.8 * Math.sin(t * 5)) * plugged : 0, t < T.picky ? k(T.skull, T.coch2) : 1);
    toMic.show(k(T.now, T.mic) * (1 - k(T.tryIt - 0.2, T.tryIt + 0.2)), k(T.now, T.mic + 0.4));
    larM.emissiveIntensity = 3 * (k(T.vocal - 0.1, T.vocal + 0.3) * (1 - k(T.picky - 0.3, T.picky)) + plugged) * (0.7 + 0.3 * Math.sin(t * 30));
    // the moving parts hear the sound
    const hit = t > T.drum && t < T.but ? 1 : t > T.so && t < T.now ? 1 : 0;
    drum.scale.set(1, 1, 1 + 0.5 * hit * Math.sin(t * 40)); oss.forEach((o, i) => { o.rotation.z = i * 0.4 + 0.12 * hit * Math.sin(t * 40 - i); });
    ossM.emissiveIntensity = 0.6 * k(T.bones, T.bones + 0.3) * (1 - k(T.coch, T.coch + 0.4)) + 0.3 * hit;
    const blue = t < T.but ? k(T.coch, T.coch + 0.3) : t > T.so && t < T.now ? 0.8 : 0, amber = t > T.coch2 && t < T.picky ? 1 : t > T.so && t < T.now ? 0.8 : plugged * 1.3;
    cochM.emissive.setRGB(0.25 * blue + 1.0 * amber, 0.6 * blue + 0.55 * amber, 1.0 * blue + 0.15 * amber); cochM.emissiveIntensity = 0.45;
    cochGlow.color.setRGB(0.3 * blue + amber, 0.6 * blue + 0.55 * amber, blue + 0.2 * amber); cochGlow.intensity = 1.5 * (blue + amber);
    // rings off the lips: the opening, the recording, the ending
    const talking = t < T.fake + 0.8 || (t > T.when && t < T.ear + 0.6) || (t > T.now && t < T.mic + 0.6) || t > T.so2;
    rings.forEach((r, i) => { const life = (t * 0.9 + i / rings.length) % 1; r.scale.setScalar(0.4 + life * (t > T.so2 ? 9 : 4)); (r.material as THREE.MeshBasicMaterial).opacity = talking ? (t > T.so2 ? 0.4 : 0.7) * (1 - life) : 0; });
    others.forEach((o) => { o.visible = t > T.so2; });
    // the phone's waveform: full in the opening, thin once the bass is gone
    const thin = k(T.gone2, T.thinner), level = (t < T.when ? 1 : t > T.now ? mix(1, 0.35, thin) : 0.15);
    for (let i = 0; i < BARS; i++) { const x = -0.65 + (i / (BARS - 1)) * 1.3, n = Math.abs(Math.sin(i * 1.7 + t * 9) * Math.sin(i * 0.6 - t * 4.1)); put(bars, i, x, 0.2, 0.11, [1, level * (0.08 + n * mix(1.3, 0.55, thin)), 1]); }
    (bars.material as THREE.MeshBasicMaterial).color.set(thin > 0.5 ? '#9ec9ff' : '#5fb4ff');
    recDot.visible = Math.sin(t * 5) > -0.3;
    // the finger comes in from outside and seals the canal
    const fIn = k(T.plug - 0.5, T.plug + 0.5) * (1 - k(T.so2 - 0.2, T.so2 + 0.6));
    const fd = mix(6, 1.5, fIn); finger.position.set(EAR[0] + fd * 0.55, EAR[1] + 0.05 + fd * 0.1, EAR[2] + 0.3 + fd * 0.83); finger.rotation.set(0.1, 0.6, 0); finger.visible = fIn > 0.01;
    lo.show(t > T.picky - 0.5 && t < T.so + 0.5 ? 1 : 0); hi.show(t > T.picky - 0.5 && t < T.so + 0.5 ? 1 : 0); slab.visible = t > T.picky - 0.5 && t < T.so + 0.5;

    // camera
    if (t < T.when) return look(lerp3([8, -2, 42], [6, -1, 34], k(0, T.when)), lerp3([6, -4.5, 1], [3.5, -2.5, 1], k(T.fake - 0.5, T.when)), 36);
    if (t < T.down) { const q = k(T.when, T.down); return look(lerp3([8, 0, 22], [2, 1, 17], q), lerp3([3, -1.5, 1.5], [0.5, 0, 3.5], k(T.mouth, T.down)), 34); }
    if (t < T.hears) {
      const steps: [number, V3, V3, number][] = [[T.down, [-0.2, 0.9, 9.5], [-0.6, 0.1, 4.0], 30], [T.canal, [0.3, 0.9, 5.3], [-0.5, 0.15, 3.0], 34], [T.drum, [0.4, 0.8, 3.9], DRUM, 36], [T.bones, [0.5, 1.2, 3.4], ossAt[1], 36], [T.coch, [1.7, 1.5, 3.7], COCH, 36]];
      let i = 0; while (i < steps.length - 1 && t > steps[i + 1][0]) i++;
      const a = steps[i], b = steps[Math.min(i + 1, steps.length - 1)], q = b === a ? 0 : smooth(a[0], b[0], t + 0.6);
      return look(lerp3(a[1], b[1], q), lerp3(a[2], b[2], q), mix(a[3], b[3], q));
    }
    if (t < T.but) return look(lerp3([1.7, 1.5, 3.7], [1.5, 1.5, 8.5], k(T.hears, T.but)), lerp3(COCH, [-0.2, 0.2, 2.4], k(T.hears, T.but)), 36);
    if (t < T.picky) { const q = k(T.but, T.skull); return look(lerp3([1.5, 1.5, 8.5], [6, -1, 19], q), lerp3([-0.2, 0.2, 2.4], [0.8, -2.8, 1], q), 36 - 2 * k(T.skull, T.picky)); }
    if (t < T.so) { const q = k(T.picky, T.so); return look([SLAB[0] + mix(-1, 1, q), SLAB[1] + 1.2, SLAB[2] + 11.5], [SLAB[0], SLAB[1], SLAB[2] + 1], 36, {fog: '#0a0d12'}); }
    if (t < T.now) return look(lerp3([2.0, 1.6, 4.6], [1.6, 1.3, 3.9], k(T.so, T.now)), COCH, 38);
    if (t < T.tryIt) {
      const q = k(T.now, T.mic + 0.5), z = k(T.gone2 - 0.3, T.thinner);
      return look(lerp3(lerp3([6, -2, 24], [12, -5, 18], q), [14.5, -8.6, 8.4], z), lerp3(lerp3([4, -4, 1], [7.5, -7, 1.5], q), PHONE, z), 34);
    }
    if (t < T.so2) { const q = k(T.tryIt, T.plug + 0.5); return look(lerp3([3, 0.5, 14], [1.6, 0.6, 9.5], q), lerp3([0.5, -0.5, 2.5], [-0.2, 0.1, 3.0], q), 34); }
    const q = k(T.so2, VOICE.total); return look(lerp3([8, 2, 34], [9, 4, 44], q), [9, -2.5, -1], 40);
  };
  return {scene, update};
};

export const Voice: React.FC<{blur: number}> = ({blur}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig();
  return <AbsoluteFill style={{background: '#000'}}><Stage t={frame / fps} fps={fps} width={width} height={height} build={build} blur={blur} /></AbsoluteFill>;
};
