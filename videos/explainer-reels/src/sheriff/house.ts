import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {clone as cloneRig} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {mix, rng, smooth, TAU} from '../engine/surfaces';
import type {Assets, Move} from './look';

/** James's house, seen from the yard at night. The front wall is the plane z = 0 facing +z; the living room is behind it (z < 0). */

/** Natural walking arms. The recorded walk holds the forearms out at 90 degrees with the wrists cocked back (JT, 2026-12-22: never again), so the arms are posed here: hanging, each swinging with the opposite thigh, thumbs forward, fingers relaxed. `torch` closes the right hand round a flashlight and quiets that arm. Call restore() before the mixer and pose() after it: the mixer does not rewrite a bone that did not move, so turns would pile up. */
export const walkArms = (bone: (n: string) => THREE.Object3D) => {
  const names = ['L', 'R'].flatMap((s) => ['Arm', 'Fore', 'Hand', 'Fing', 'Tip'].map((n) => n + s)), base = names.map((n) => bone(n).quaternion.clone()), up = new THREE.Vector3(0, 1, 0);
  const at = (n: string) => bone(n).getWorldPosition(new THREE.Vector3()), between = (a: string, b: string) => at(b).sub(at(a));
  const turn = (n: string, q: THREE.Quaternion) => { const b = bone(n), pw = b.parent!.getWorldQuaternion(new THREE.Quaternion()), w = b.getWorldQuaternion(new THREE.Quaternion()).premultiply(q); b.quaternion.copy(pw.invert().multiply(w)); b.updateMatrixWorld(true); };
  const aim = (n: string, now: THREE.Vector3, want: THREE.Vector3) => turn(n, new THREE.Quaternion().setFromUnitVectors(now.normalize(), want.clone().normalize()));
  const grip = new THREE.Vector3();
  return {grip, restore: () => names.forEach((n, i) => bone(n).quaternion.copy(base[i])), pose: (w = 1, torch = false) => {
    names.forEach((n, i) => base[i].copy(bone(n).quaternion)); if (w <= 0) return;
    const r = between('ThighL', 'ThighR').normalize().add(between('ArmL', 'ArmR').normalize()).setY(0).normalize(), f = new THREE.Vector3().crossVectors(up, r);
    for (const s of ['L', 'R']) {
      const o = s === 'L' ? 'R' : 'L', hold = torch && s === 'R', out = r.clone().multiplyScalar(s === 'R' ? 1 : -1), swing = THREE.MathUtils.clamp(between(`Thigh${o}`, `Shin${o}`).normalize().dot(f) - between(`Thigh${s}`, `Shin${s}`).normalize().dot(f), -0.9, 0.9) * (hold ? 0.12 : 0.36);
      const dir = (a: number, side: number) => new THREE.Vector3().addScaledVector(up, -Math.cos(a)).addScaledVector(f, Math.sin(a)).addScaledVector(out, side), fore = swing + 0.16 + Math.max(0, swing) * 0.4;
      aim(`Arm${s}`, between(`Arm${s}`, `Fore${s}`), dir(swing - 0.03, 0.2)); aim(`Fore${s}`, between(`Fore${s}`, `Hand${s}`), dir(fore, 0.04));
      const hd = dir(hold ? 0.12 : fore + 0.06, 0); aim(`Hand${s}`, between(`Hand${s}`, `Fing${s}`), hd); hd.normalize();
      // roll the forearm and the hand so that the thumb leads and the palm faces the thigh
      for (const [n, k] of [['Fore', 0.6], ['Hand', 1]] as const) { const ax = n === 'Fore' ? between(`Fore${s}`, `Hand${s}`).normalize() : hd, th = between(`Hand${s}`, `Thumb${s}`).projectOnPlane(ax).normalize(), to = f.clone().addScaledVector(out, hold ? -0.35 : -2.2).projectOnPlane(ax).normalize(), a = Math.atan2(new THREE.Vector3().crossVectors(th, to).dot(ax), th.dot(to)); turn(`${n}${s}`, new THREE.Quaternion().setFromAxisAngle(ax, a * k)); }
      const palm = out.clone().multiplyScalar(-1).addScaledVector(f, -0.35).projectOnPlane(hd).normalize(), curl = (a: number) => hd.clone().multiplyScalar(Math.cos(a)).addScaledVector(palm, Math.sin(a));
      aim(`Fing${s}`, between(`Fing${s}`, `Tip${s}`), curl(hold ? 1.25 : 0.3)); const tip = bone(`Tip${s}`), ty = new THREE.Vector3(0, 1, 0).applyQuaternion(tip.getWorldQuaternion(new THREE.Quaternion())); aim(`Tip${s}`, ty, curl(hold ? 2.7 : 0.65));
      if (hold) grip.copy(at(`Fing${s}`)).addScaledVector(palm, 0.032).addScaledVector(hd, -0.005);
    }
    if (w < 1) names.forEach((n, i) => { const q = bone(n).quaternion.clone(); bone(n).quaternion.slerpQuaternions(base[i], q, w); bone(n).updateMatrixWorld(true); });
  }};
};

/** A man playing recorded motion on flat ground at y. The texture keeps skin and clothes; `tint` multiplies it. */
export const man = (A: Assets, move: Move, at: THREE.Vector3, face: number, tint = '#ffffff', speed = 1, t0 = 0, pin = false) => {
  const o = cloneRig(A.moves[move].scene) as THREE.Group, mix = new THREE.AnimationMixer(o), clip = A.moves[move].clip; mix.clipAction(clip).play();
  o.traverse((c: any) => { if (c.isMesh) { c.material = c.material.clone(); c.material.color = new THREE.Color(tint); c.material.metalness = 0; c.material.roughness = 0.8; c.castShadow = c.receiveShadow = true; c.frustumCulled = false; } });
  o.position.copy(at); o.rotation.y = face;
  const bone = (n: string) => o.getObjectByName(n)!;
  const hips = bone('Hips'), hw = new THREE.Vector3();
  return {o, bone, tick: (t: number) => { mix.setTime(Math.min(clip.duration - 0.01, Math.max(0, t0 + t * speed))); o.updateMatrixWorld(true);
    if (pin) { hips.getWorldPosition(hw); o.position.x += at.x - hw.x; o.position.z += at.z - hw.z; o.updateMatrixWorld(true); } }}; // pin: hold the hips over `at` (clips that wander)
};

export const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/** Clapboard siding: horizontal boards with a shadow line under each lap. */
export const siding = () => canvasTex(256, 256, (x) => { for (let i = 0; i < 8; i++) { const y = i * 32, g = x.createLinearGradient(0, y, 0, y + 32); g.addColorStop(0, '#6c7078'); g.addColorStop(0.85, '#5d6168'); g.addColorStop(0.9, '#2a2c30'); g.addColorStop(1, '#3a3c41'); x.fillStyle = g; x.fillRect(0, y, 256, 32); } for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},.05)`; x.fillRect(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 30, 1); } });
export const planks = () => canvasTex(512, 512, (x) => { const r = rng(4); for (let i = 0; i < 8; i++) { const l = 80 + r() * 40; x.fillStyle = `rgb(${l + 30},${l},${l - 30})`; x.fillRect(0, i * 64, 512, 64); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, i * 64 + 62, 512, 2); x.fillRect(r() * 512, i * 64, 2, 64); for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(40,20,0,${0.05 + r() * 0.08})`; x.fillRect(0, i * 64 + r() * 64, 512, 1); } } });
export const wallpaper = () => canvasTex(256, 256, (x) => { x.fillStyle = '#8a7b62'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? 'rgba(255,240,210,.06)' : 'rgba(60,40,20,.06)'; x.fillRect(i * 16, 0, 8, 256); } });

/** The football game on the TV: a green field with yard lines and two teams (orange, navy) in a play. No logos, no text. */
const tvScreen = () => {
  const c = document.createElement('canvas'); c.width = 384; c.height = 216; const x = c.getContext('2d')!, t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const draw = (s: number, flash: number) => {
    const g = x.createLinearGradient(0, 0, 0, 216); g.addColorStop(0, '#1d4a1f'); g.addColorStop(1, '#3f8a3a'); x.fillStyle = g; x.fillRect(0, 0, 384, 216);
    x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 2; for (let i = -2; i < 9; i++) { const xx = ((i * 52 - s * 18) % 520 + 520) % 520 - 60; x.beginPath(); x.moveTo(xx, 40); x.lineTo(xx - 40, 216); x.stroke(); }
    x.fillStyle = 'rgba(10,10,20,.9)'; x.fillRect(0, 0, 384, 36); // crowd stand
    for (let i = 0; i < 11; i++) for (const team of [0, 1]) { const ph = i * 1.7 + team * 0.4, px = 150 + team * 40 + Math.sin(ph) * 40 + s * (team ? 30 : 34) % 60 + Math.sin(s * 3 + ph) * 6, py = 70 + (i / 11) * 120 + Math.sin(s * 2 + ph) * 4;
      x.fillStyle = team ? '#f26a1b' : '#1b2a5a'; x.fillRect(px, py, 6, 11); x.fillStyle = '#ddd'; x.fillRect(px + 1, py - 3, 4, 3); }
    x.fillStyle = 'rgba(20,24,60,.95)'; x.fillRect(16, 190, 200, 16); x.fillStyle = '#f26a1b'; x.fillRect(16, 190, 30, 16); // score bug (blocks only)
    if (flash) { x.fillStyle = `rgba(0,0,0,${flash})`; x.fillRect(0, 0, 384, 216); }
    t.needsUpdate = true;
  };
  return {t, draw};
};

/** Shot 1-3: through the living-room window. James in the recliner yells at the game; at FLASH the room goes electric blue in silence; at BOOM the house shakes. */
export const room = (A: Assets, FLASH = 4, BOOM = 6.2) => {
  const scene = new THREE.Scene(); scene.environment = A.sky; scene.environmentIntensity = 0.12;
  scene.background = new THREE.Color('#05070c'); scene.fog = new THREE.FogExp2('#05070c', 0.03);
  const W = 2.3, H = 1.45, SILL = 0.85;
  // front wall with the window cut out
  const s = new THREE.Shape(); s.moveTo(-6, -0.4); s.lineTo(6, -0.4); s.lineTo(6, 3.2); s.lineTo(-6, 3.2); s.lineTo(-6, -0.4);
  const hole = new THREE.Path(); hole.moveTo(-W / 2, SILL); hole.lineTo(W / 2, SILL); hole.lineTo(W / 2, SILL + H); hole.lineTo(-W / 2, SILL + H); hole.lineTo(-W / 2, SILL); s.holes.push(hole);
  const wg = new THREE.ExtrudeGeometry(s, {depth: 0.18, bevelEnabled: false}); wg.translate(0, 0, -0.18);
  const sd = siding(); sd.repeat.set(1 / 1.6, 1 / 1.6);
  const wall = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({map: sd, roughness: 0.85})); wall.castShadow = wall.receiveShadow = true; scene.add(wall);
  const trim = new THREE.MeshStandardMaterial({color: '#d9d4c8', roughness: 0.6}), box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material = trim) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; scene.add(b); return b; };
  box(W + 0.3, 0.12, 0.08, 0, SILL + H + 0.06, 0.02); box(W + 0.4, 0.06, 0.2, 0, SILL - 0.03, 0.06); box(0.12, H, 0.08, -W / 2 - 0.06, SILL + H / 2, 0.02); box(0.12, H, 0.08, W / 2 + 0.06, SILL + H / 2, 0.02);
  box(0.05, H, 0.05, 0, SILL + H / 2, -0.08); box(W, 0.05, 0.05, 0, SILL + H * 0.55, -0.08); // sash bars
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshPhysicalMaterial({color: '#0a0c10', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.12, envMapIntensity: 3})); glass.position.set(0, SILL + H / 2, -0.09); scene.add(glass);
  // the room: 7 m wide, 5 m deep, 2.6 m high
  const fl = planks(); fl.repeat.set(1 / 1.4, 1 / 1.4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7, 5).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: fl, roughness: 0.6})); floor.position.set(0, 0, -2.6); floor.receiveShadow = true; scene.add(floor);
  const wp = wallpaper(); wp.repeat.set(3, 1.2);
  const wm = new THREE.MeshStandardMaterial({map: wp, roughness: 0.9, side: THREE.BackSide}), shell = new THREE.Mesh(new THREE.BoxGeometry(7, 2.6, 5), wm); shell.position.set(0, 1.3, -2.6); shell.receiveShadow = true; scene.add(shell);
  // back wall: a framed picture and a shelf with bottles
  box(0.8, 0.55, 0.04, -0.9, 1.65, -5.07, new THREE.MeshStandardMaterial({color: '#2a1d12', roughness: 0.5}));
  box(0.68, 0.43, 0.01, -0.9, 1.65, -5.045, new THREE.MeshStandardMaterial({color: '#4c5a62', roughness: 0.3}));
  box(1.6, 0.04, 0.25, 1.4, 1.2, -4.97, new THREE.MeshStandardMaterial({color: '#3a2716', roughness: 0.6}));
  const bottleG = new THREE.LatheGeometry([[0, 0], [0.035, 0], [0.036, 0.15], [0.014, 0.2], [0.013, 0.25], [0, 0.25]].map(([a, b]) => new THREE.Vector2(a, b)), 16), btlM = new THREE.MeshPhysicalMaterial({color: '#3a1f08', roughness: 0.1, transmission: 0, clearcoat: 1});
  const shelfBottles: THREE.Mesh[] = []; for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(bottleG, btlM); b.position.set(0.9 + i * 0.22, 1.22, -4.95); scene.add(b); shelfBottles.push(b); }
  // recliner, facing the TV on the left wall; James sits in it side-on to us
  const fab = new THREE.MeshStandardMaterial({color: '#4a3326', roughness: 0.95}), rb = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, 0.07), fab); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = m.receiveShadow = true; return m; };
  const chair = new THREE.Group(); chair.add(rb(0.62, 0.42, 0.65, 0, 0.21, 0), rb(0.62, 0.14, 0.6, 0, 0.47, 0.02), rb(0.62, 0.85, 0.25, 0, 0.75, -0.4, -0.25), rb(0.16, 0.25, 0.75, -0.39, 0.58, -0.02), rb(0.16, 0.25, 0.75, 0.39, 0.58, -0.02), rb(0.5, 0.12, 0.42, 0, 0.36, 0.55, 1.2));
  const CH = new THREE.Vector3(0.5, 0, -2.6), FACE = -1.03; chair.position.copy(CH); chair.rotation.y = FACE; scene.add(chair); // three-quarters to us, facing the TV by the window
  // the TV on the left wall
  const tv = tvScreen(), tvG = new THREE.Group(); tvG.position.set(-2.6, 1.05, -0.9); tvG.rotation.y = Math.PI / 2 + 0.35; scene.add(tvG);
  const bez = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.74, 0.06), new THREE.MeshStandardMaterial({color: '#050505', roughness: 0.3})); tvG.add(bez);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.66), new THREE.MeshBasicMaterial({map: tv.t, toneMapped: false})); scr.position.z = 0.031; tvG.add(scr);
  box(1.5, 0.5, 0.45, -2.75, 0.25, -0.9, new THREE.MeshStandardMaterial({color: '#241a12', roughness: 0.7})).rotation.y = Math.PI / 2 - 0.25;
  const tvL = new THREE.PointLight('#9fb8ff', 6, 7, 2); tvL.position.set(-2.0, 1.05, -1.1); scene.add(tvL);
  // a warm floor lamp in the far corner and a ceiling fan
  const lamp = new THREE.PointLight('#ffb070', 7, 8, 2); lamp.position.set(2.6, 1.5, -4.4); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.002; lamp.shadow.normalBias = 0.03; scene.add(lamp);
  box(0.36, 0.3, 0.36, 2.6, 1.55, -4.4, new THREE.MeshStandardMaterial({color: '#e8c89a', emissive: '#ffb070', emissiveIntensity: 1.6, roughness: 0.9}));
  box(0.03, 1.4, 0.03, 2.6, 0.7, -4.4, new THREE.MeshStandardMaterial({color: '#222', metalness: 0.7, roughness: 0.4}));
  const fan = new THREE.Group(); fan.position.set(0.1, 2.38, -2.5); scene.add(fan); const fanM = new THREE.MeshStandardMaterial({color: '#3b2a1c', roughness: 0.6});
  fan.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.12, 16), new THREE.MeshStandardMaterial({color: '#8a7a5a', metalness: 0.6, roughness: 0.4})));
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.01, 0.13), fanM); b.position.x = 0.38; const p = new THREE.Group(); p.rotation.y = (i / 4) * TAU; p.add(b); fan.add(p); }
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22), fanM); rod.position.y = 0.12; fan.add(rod);
  // James: seated, a little forward in the chair, facing the TV
  const J = man(A, 'sit', new THREE.Vector3(CH.x, 0.0, CH.z), FACE, '#efe3d6');
  scene.add(J.o); J.tick(3.2); const hip = J.bone('Hips').getWorldPosition(new THREE.Vector3()); J.o.position.y += 0.62 - hip.y; J.o.position.x += CH.x - hip.x; J.o.position.z += CH.z - hip.z; // seat his hips on the cushion
  const armR = J.bone('ArmR'), foreR = J.bone('ForeR'), qa = new THREE.Quaternion(), qx = new THREE.Quaternion(), AX = new THREE.Vector3(1, 0, 0);
  console.log('HIP', hip.toArray().map((v) => v.toFixed(2)).join(' '));
  const beer = new THREE.Mesh(bottleG, btlM); beer.scale.setScalar(1.05); J.bone('HandR').add(beer); beer.position.set(0, 0.06, 0.02); beer.rotation.x = Math.PI;
  // the flash: a huge electric-blue light from outside, high and to the right (where it will come down)
  const flash = new THREE.DirectionalLight('#7fc4ff', 0); flash.position.set(8, 12, 14); flash.target.position.set(0, 1, -3); flash.castShadow = true; flash.shadow.mapSize.set(2048, 2048); flash.shadow.bias = -0.0005; flash.shadow.normalBias = 0.02; Object.assign(flash.shadow.camera, {left: -6, right: 6, top: 6, bottom: -6}); scene.add(flash, flash.target);
  const flashFill = new THREE.PointLight('#3f8cff', 0, 14, 1.5); flashFill.position.set(1.5, 1.6, 0.6); scene.add(flashFill); // the blue pouring in through the glass
  const moon = new THREE.DirectionalLight('#7f95c8', 0.25); moon.position.set(-10, 14, 10); scene.add(moon);
  // yard: a strip of lawn and a couple of dark shrubs in the foreground
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(30, 14).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#1a2016', roughness: 1})); lawn.position.set(0, -0.35, 7); lawn.receiveShadow = true; scene.add(lawn);
  const rr = rng(3); for (let i = 0; i < 26; i++) { const f = A.fern.clone(true); f.scale.setScalar(1.4 + rr() * 1.2); f.position.set(-3.5 + rr() * 7, -0.35, 0.4 + rr() * 1.2); f.rotation.y = rr() * TAU; f.traverse((c: any) => { if (c.isMesh) { c.material = c.material.clone(); c.material.color = new THREE.Color('#5a6a50'); } }); scene.add(f); }
  // dust shaken out of the ceiling at the boom
  const N = 700, dp = new Float32Array(N * 3), dv = new Float32Array(N); for (let i = 0; i < N; i++) { dp[i * 3] = -3 + rr() * 6; dp[i * 3 + 1] = 2.55; dp[i * 3 + 2] = -0.3 - rr() * 4.5; dv[i] = 0.2 + rr() * 0.5; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp.slice(), 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({color: '#d8c6a8', size: 0.012, transparent: true, opacity: 0.8, depthWrite: false})); scene.add(dust);
  const cam = new THREE.PerspectiveCamera(36, 9 / 16, 0.05, 200), base = new THREE.Vector3(1.7, 1.45, 5.0);
  const tick = (t: number) => {
    const f = smooth(FLASH, FLASH + 0.08, t) * (1 - smooth(FLASH + 0.25, FLASH + 2.6, t)), fl2 = f * (0.85 + 0.15 * Math.sin(t * 90));
    flash.intensity = fl2 * 9; scene.environmentIntensity = 0.12 + fl2 * 0.5; flashFill.intensity = fl2 * 18;
    tv.draw(t, 0); tvL.intensity = 5 + 1.5 * Math.sin(t * 7) * Math.sin(t * 2.3); tvL.color.setHSL(0.6 + 0.05 * Math.sin(t * 1.3), 0.5, 0.7);
    lamp.intensity = 7 * (t > BOOM + 0.05 && t < BOOM + 0.25 ? 0.3 : 1);
    fan.rotation.y = t * 2.2 + Math.max(0, t - BOOM) * 0.6; const k = t > BOOM ? Math.exp(-(t - BOOM) * 2.5) : 0; fan.rotation.z = 0.08 * k * Math.sin((t - BOOM) * 30);
    shelfBottles.forEach((b, i) => { b.rotation.z = 0.06 * k * Math.sin((t - BOOM) * (40 + i * 7)); b.position.x = 0.9 + i * 0.22 + 0.01 * k * Math.sin((t - BOOM) * 55 + i); });
    const pa = dg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < N; i++) { const a = t - BOOM - dv[i] * 0.3; pa.setY(i, a > 0 ? 2.55 - a * dv[i] * 0.6 - 0.4 * a * a * dv[i] : 2.55); pa.setX(i, dp[i * 3] + Math.sin(a * 2 + i) * 0.03 * Math.max(0, a)); } pa.needsUpdate = true; dust.visible = t > BOOM;
    // he lifts the bottle and yells through the first beat; at the flash he stops and turns to the window
    J.tick(3.2 + t * 0.28); // only the seated part of the clip
    const yell = smooth(0.4, 0.9, t) * (1 - smooth(1.8, 2.6, t)) + 0.6 * smooth(FLASH - 0.5, FLASH, t) * 0; // throws his arm up on "come ON"
    qa.copy(armR.quaternion).multiply(qx.setFromAxisAngle(AX, -1.6 * yell)); armR.quaternion.copy(qa); foreR.quaternion.multiply(qx.setFromAxisAngle(AX, -0.9 * yell)); J.o.updateMatrixWorld(true);
    const sh = k * 0.035; cam.position.set(base.x + 0.06 * Math.sin(t * 0.4) - t * 0.03 + sh * Math.sin(t * 61), base.y + 0.03 * Math.sin(t * 0.53) + sh * Math.sin(t * 47 + 1), base.z - t * 0.12);
    cam.lookAt(-0.35, 1.15, -2.6); cam.rotateZ(0.004 * Math.sin(t * 0.7) + sh * 0.3 * Math.sin(t * 37));
  };
  return {scene, cam, tick, look: {barrel: 0.02, split: 0.0008, sat: 0.9, vig: 0.75, grain: 0.035, tint: new THREE.Vector3(1.02, 1, 0.98)}, bloom: [0.5, 0.6, 0.85] as [number, number, number], exposure: 1.0};
};

/** Shots 1-3: the porch. James in a porch chair with a beer and the game on a little radio, the house behind him (camera on the porch, facing him).
 * At GLOW the sky goes electric blue and BOOM rolls over (the object breaking the sound barrier high up); he gets up. At CUT the camera is behind him:
 * the object glides down across the sky, heavy and burning, trailing fire and smoke, and drops behind the ridge (screen right) at HIT.
 * The impact sound comes later (distance); then the orange glow pulses up. Camera looks +z out of the porch, so screen right is -x. */
export const porch = (A: Assets, GLOW = -8.6, BOOM = 0, STAND = -9, CUT = -1, HIT = 4.4, THUD = 5.4) => { // the film opens behind him, on the boom, with the thing already burning across the sky (JT, 2026-12-22)
  const scene = new THREE.Scene(); scene.environment = A.sky; scene.environmentIntensity = 0.1; scene.fog = new THREE.FogExp2('#0a0f1a', 0.0009);
  const sky = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {glow: {value: 0}, blue: {value: 0}, t: {value: 0}},
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float glow;uniform float blue;uniform float t;varying vec3 p;float h(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5453);}
    float vn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(vec3(i,0.)),h(vec3(i+vec2(1.,0.),0.)),f.x),mix(h(vec3(i+vec2(0.,1.),0.)),h(vec3(i+1.,0.)),f.x),f.y);}
    void main(){float y=p.y;vec3 c=mix(vec3(.03,.04,.07),vec3(.008,.012,.028),smoothstep(0.,.5,y));vec3 g=floor(p*700.);c+=vec3(.8,.85,1.)*step(.997,h(g))*smoothstep(.04,.25,y)*(.4+.6*h(g+1.));
      c+=vec3(.25,.5,1.)*blue*(.35+.65*smoothstep(-.1,.6,y));
      vec2 d=vec2(atan(p.x,p.z)+.2,y-.02);vec2 cq=vec2(atan(p.x,p.z)*5.,y*16.)+vec2(t*.03,0.);float k=exp(-dot(d*vec2(3.,7.),d*vec2(3.,7.)));float cl=.45+.85*(vn(cq)*.55+vn(cq*2.1+7.)*.3+vn(cq*4.3+3.)*.15);c+=vec3(1.,.42,.12)*glow*k*cl*1.4;gl_FragColor=vec4(c,1.);}`});
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(5000, 64, 32), sky));
  // the ridge: a black hump of forested hill across the valley
  const rg = new THREE.PlaneGeometry(4000, 400, 400, 1), rp = rg.attributes.position; for (let i = 0; i < rp.count; i++) { const x = rp.getX(i); if (rp.getY(i) > 0) rp.setY(i, 40 + 70 * Math.exp(-(((x + 500) / 900) ** 2)) + 25 * Math.sin(x / 210) + 6 * Math.sin(x / 23) + 3 * Math.sin(x / 7.1)); else rp.setY(i, -60); }
  const ridge = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({color: '#020305', fog: false})); ridge.position.set(0, 0, 1600); ridge.rotation.y = Math.PI; scene.add(ridge);
  // the object's path: in high from the left, sagging as it slows and drops, behind the ridge at HIT
  const FROM = new THREE.Vector3(1100, 1150, 3200), TO = new THREE.Vector3(-350, 40, 1700);
  const path = (te: number) => { const u = clamp01((te - GLOW) / (HIT - GLOW)), w = u * 0.8 + 0.2 * u * u; return new THREE.Vector3(mix(FROM.x, TO.x, w), mix(FROM.y, TO.y, Math.pow(w, 1.25)), mix(FROM.z, TO.z, w)); };
  // fire and smoke puffs shed along the path: each puff i was shed i*dt seconds ago
  const puffs = (n: number, additive: boolean) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('col', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, fog: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: 'attribute float size;attribute vec4 col;varying vec4 c;void main(){c=col;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*900./-mv.z;gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'varying vec4 c;void main(){vec2 q=gl_PointCoord-.5;float r=dot(q,q)*4.;float a=exp(-r*3.)*(1.-smoothstep(.8,1.,r));gl_FragColor=vec4(c.rgb*a,c.a*a);}'});
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts); return g;
  };
  const NF = 130, NS = 140, fireG = puffs(NF, true), smokeG = puffs(NS, false), jit = rng(11), jx = Array.from({length: NS}, () => [jit() - 0.5, jit() - 0.5, jit() - 0.5]);
  const headM = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: {a: {value: 0}},
    vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float a;varying vec2 u;void main(){float r=length(u)*2.;vec3 c=vec3(.75,.88,1.)*(exp(-r*r*40.)*6.+exp(-r*r*5.)*1.2)+vec3(.4,.6,1.)*exp(-r*1.8)*.5;gl_FragColor=vec4(c*a*smoothstep(1.,.35,r),1.);}'}));
  scene.add(headM);
  const head = new THREE.PointLight('#7fc4ff', 0, 0, 2); scene.add(head);
  const beyond = new THREE.PointLight('#ff7a30', 0, 0, 2); beyond.position.set(-330, 60, 1500); scene.add(beyond);
  const skyBlue = new THREE.DirectionalLight('#6fa8ff', 0); skyBlue.position.set(4, 10, 12); skyBlue.target.position.set(0, 1, 0); skyBlue.castShadow = true; skyBlue.shadow.mapSize.set(1024, 1024); skyBlue.shadow.bias = -0.002; skyBlue.shadow.normalBias = 0.03; Object.assign(skyBlue.shadow.camera, {left: -5, right: 5, top: 5, bottom: -5}); scene.add(skyBlue, skyBlue.target);
  // porch: floor, posts, rail, roof, the front wall and door behind him, and a warm bulb by the door
  const sd = siding(); sd.repeat.set(1 / 1.6, 1 / 1.6); const wood = planks(); wood.repeat.set(1 / 1.4, 1 / 1.4);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  const paint = new THREE.MeshStandardMaterial({color: '#d4cfc2', roughness: 0.7}), deck = new THREE.MeshStandardMaterial({map: wood, roughness: 0.7, color: '#9a8a7a'});
  add(new THREE.BoxGeometry(8, 0.12, 3), deck, 0, 0.3, 1.5);
  add(new THREE.BoxGeometry(8, 3.2, 0.2), new THREE.MeshStandardMaterial({map: sd, roughness: 0.85}), 0, 1.9, -0.1);
  add(new THREE.BoxGeometry(1, 2.1, 0.06), new THREE.MeshStandardMaterial({color: '#3a2a20', roughness: 0.6}), 1.2, 1.4, 0.02);
  const win = add(new THREE.BoxGeometry(1.3, 1.0, 0.04), new THREE.MeshStandardMaterial({color: '#1a140c', emissive: '#ffb070', emissiveIntensity: 0.25, roughness: 0.3}), -1.4, 1.7, 0.01); win.castShadow = false; // a lit window behind him
  add(new THREE.BoxGeometry(8.4, 0.12, 3.4), paint, 0, 3.0, 1.6);
  for (const x of [-3.6, -1.2, 1.85, 3.6]) add(new THREE.BoxGeometry(0.14, 2.7, 0.14), paint, x, 1.65, 2.9); // 1.85, not 1.2: that post hid the falling object
  add(new THREE.BoxGeometry(8, 0.08, 0.1), paint, 0, 1.25, 2.9); add(new THREE.BoxGeometry(8, 0.06, 0.06), paint, 0, 0.45, 2.9);
  for (let x = -3.9; x < 3.9; x += 0.13) if (Math.abs(x) > 0.5) add(new THREE.BoxGeometry(0.04, 0.8, 0.04), paint, x, 0.85, 2.9);
  const bulbL = new THREE.PointLight('#ffb466', 6, 9, 2); bulbL.position.set(0.5, 2.3, 0.25); bulbL.castShadow = true; bulbL.shadow.mapSize.set(1024, 1024); bulbL.shadow.bias = -0.002; bulbL.shadow.normalBias = 0.03; scene.add(bulbL);
  add(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({color: '#fff', emissive: '#ffc078', emissiveIntensity: 8}), 0.5, 2.3, 0.15);
  // his chair (wood, facing the yard), a side table with a little radio playing the game and two empties
  const oak = new THREE.MeshStandardMaterial({color: '#5a3d24', roughness: 0.75}), CH = new THREE.Vector3(0.35, 0.36, 1.55);
  const rbx = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, rx = 0) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.02), m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  rbx(0.6, 0.06, 0.55, oak, CH.x, CH.y + 0.44, CH.z); rbx(0.6, 0.62, 0.05, oak, CH.x, CH.y + 0.8, CH.z - 0.3, -0.18);
  for (const [dx, dz] of [[-0.27, -0.24], [0.27, -0.24], [-0.27, 0.24], [0.27, 0.24]]) rbx(0.05, 0.44, 0.05, oak, CH.x + dx, CH.y + 0.22, CH.z + dz);
  for (const dx of [-0.31, 0.31]) rbx(0.06, 0.04, 0.5, oak, CH.x + dx, CH.y + 0.66, CH.z);
  const TB = new THREE.Vector3(CH.x + 0.62, CH.y, CH.z + 0.05); rbx(0.42, 0.04, 0.42, oak, TB.x, TB.y + 0.55, TB.z); rbx(0.05, 0.55, 0.05, oak, TB.x, TB.y + 0.275, TB.z);
  rbx(0.26, 0.15, 0.1, new THREE.MeshStandardMaterial({color: '#7a6a52', roughness: 0.6}), TB.x, TB.y + 0.645, TB.z - 0.06);
  const dial = rbx(0.1, 0.05, 0.012, new THREE.MeshStandardMaterial({color: '#211', emissive: '#ffb050', emissiveIntensity: 3}), TB.x + 0.05, TB.y + 0.66, TB.z - 0.004);
  dial.castShadow = false; const dialL = new THREE.PointLight('#ffb050', 0.25, 1.5, 2); dialL.position.set(TB.x + 0.05, TB.y + 0.7, TB.z + 0.1); scene.add(dialL);
  const bottleG = new THREE.LatheGeometry([[0, 0], [0.035, 0], [0.036, 0.15], [0.014, 0.2], [0.013, 0.25], [0, 0.25]].map(([a, b]) => new THREE.Vector2(a, b)), 16), btlM = new THREE.MeshPhysicalMaterial({color: '#3a1f08', roughness: 0.1, clearcoat: 1});
  for (const [dx, dz] of [[-0.13, 0.1], [0.12, 0.13]]) { const b = new THREE.Mesh(bottleG, btlM); b.position.set(TB.x + dx, TB.y + 0.57, TB.z + dz); b.castShadow = true; scene.add(b); }
  // yard and the dark trees at its edge
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(4000, 3200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#151a12', roughness: 1})); lawn.position.set(0, 0, 1550); lawn.receiveShadow = true; scene.add(lawn);
  const rr = rng(8), cone = new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0), tm = new THREE.InstancedMesh(cone, new THREE.MeshStandardMaterial({color: '#0c120d', roughness: 1}), 90), m4 = new THREE.Matrix4();
  for (let i = 0; i < 90; i++) { const x = -90 + rr() * 180, z = 70 + rr() * 80, h = 5 + rr() * 7; m4.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(h * 0.28, h, h * 0.28)); tm.setMatrixAt(i, m4); } scene.add(tm);
  // James: seated, then up out of the chair (the sit-down clip played backwards); he keeps the beer
  const SEAT = 3.4, UP = 2.6, J = man(A, 'sit', new THREE.Vector3(CH.x, 0, CH.z), 0, '#efe3d6');
  scene.add(J.o); J.tick(SEAT); const hip = J.bone('Hips').getWorldPosition(new THREE.Vector3()); J.o.position.x += CH.x - hip.x; J.o.position.y += CH.y + 0.6 - hip.y; J.o.position.z += CH.z + 0.05 - hip.z;
  const beer = new THREE.Mesh(bottleG, btlM); beer.scale.setScalar(1.05); J.bone('HandR').add(beer); beer.position.set(0, 0.06, 0.02); beer.rotation.x = Math.PI;
  // behind him after the cut: up at the rail, back to us, beer in hand (the turn clip's end pose; the swap hides in the cut)
  const J2 = man(A, 'turn', new THREE.Vector3(CH.x + 0.1, 0.36, CH.z + 0.45), 0.09 - Math.PI, '#efe3d6', 1, 0, true), arms2 = walkArms(J2.bone); scene.add(J2.o);
  const beer2 = new THREE.Mesh(bottleG, btlM); beer2.scale.setScalar(1.05); J2.bone('HandR').add(beer2); beer2.position.set(0, 0.06, 0.02); beer2.rotation.x = Math.PI;
  const cam = new THREE.PerspectiveCamera(55, 9 / 16, 0.05, 8000);
  let nod = 0; const tick = (t: number) => {
    // the object, its burning trail and its smoke
    const live = t > GLOW && t < HIT, at = path(t); headM.position.copy(at); headM.lookAt(cam.position); headM.scale.setScalar(125 + 16 * Math.sin(t * 23)); (headM.material as THREE.ShaderMaterial).uniforms.a.value = live ? smooth(GLOW, GLOW + 0.4, t) * (0.9 + 0.1 * Math.sin(t * 31)) : 0;
    head.position.copy(at); head.intensity = live ? 1.6e6 * (0.85 + 0.15 * Math.sin(t * 17)) : 0;
    const fp = fireG.attributes.position as THREE.BufferAttribute, fs = fireG.attributes.size as THREE.BufferAttribute, fc = fireG.attributes.col as THREE.BufferAttribute;
    for (let i = 0; i < NF; i++) { const a = i * 0.025, te = t - a, ok = te > GLOW && te < HIT, p = path(te); fp.setXYZ(i, p.x, p.y + a * 6, p.z); fs.setX(i, ok ? 15 + a * 22 : 0); const k = smooth(0, 0.7, a), e = Math.exp(-a * 1.6); fc.setXYZW(i, mix(0.85, 1.0, k) * 3 * e, mix(0.92, 0.42, k) * 3 * e, mix(1.0, 0.12, k) * 3 * e, 1); }
    const sp = smokeG.attributes.position as THREE.BufferAttribute, ss = smokeG.attributes.size as THREE.BufferAttribute, sc = smokeG.attributes.col as THREE.BufferAttribute;
    for (let i = 0; i < NS; i++) { const a = i * 0.07, te = t - a, ok = te > GLOW && te < HIT, p = path(te), j = jx[i], spread = 4 + a * 7; sp.setXYZ(i, p.x + j[0] * spread, p.y + a * 9 + j[1] * spread, p.z + j[2] * spread); ss.setX(i, ok ? 18 + a * 22 : 0); const lit = Math.exp(-a * 0.6) * (live ? 1 : 0.4); sc.setXYZW(i, 0.32 + 0.3 * lit, 0.34 + 0.25 * lit, 0.4 + 0.2 * lit, 0.42 * smooth(0.1, 0.6, a) * Math.exp(-a * 0.22)); }
    fp.needsUpdate = fs.needsUpdate = fc.needsUpdate = sp.needsUpdate = ss.needsUpdate = sc.needsUpdate = true;
    // the blue wash while it is up there; the flash and the glow after it lands
    const blue = live ? smooth(GLOW, GLOW + 0.6, t) * (0.8 + 0.2 * Math.sin(t * 13)) * mix(1, 0.6, smooth(CUT, HIT, t)) : 0; const burst = t >= BOOM ? Math.exp(-(t - BOOM) * 4.5) * (0.82 + 0.18 * Math.sin(t * 70)) : 0; sky.uniforms.blue.value = blue * 0.22 + burst * 1.5; skyBlue.intensity = blue * 2.2 + burst * 9; scene.environmentIntensity = 0.1 + blue * 0.25 + burst * 0.5; headM.scale.multiplyScalar(1 + burst * 5);
    const flash = t > HIT ? Math.exp(-(t - HIT) * 3) : 0, g = t > HIT ? smooth(HIT, HIT + 0.5, t) * (0.65 + 0.35 * Math.sin((t - HIT) * 2.2)) : 0;
    sky.uniforms.glow.value = g + flash * 1.5; sky.uniforms.t.value = t; beyond.intensity = (g + flash * 3) * 1.2e6;
    // James
    J.o.visible = t < CUT; J2.o.visible = t >= CUT; J2.bone('Head').rotateX(-nod); arms2.restore(); J2.tick(3.9 - Math.max(0, t - CUT) * 0.05); arms2.pose(1, true); nod = -0.22 * (1 - smooth(1.5, 4.4, t)); J2.bone('Head').rotateX(nod); // looking up at it, then down with it. Undone first: the mixer does not rewrite a bone that did not move, so turns would pile up
    if (t < STAND) J.tick(SEAT + 0.5 * smooth(0, STAND, t) + 0.04 * Math.sin(t * 1.3)); else J.tick(mix(SEAT + 0.5, UP, smooth(STAND, CUT, t)));
    // the boom and the impact shake the camera; front on him first, then behind him out to the sky
    const shake = (t >= BOOM ? Math.exp(-(t - BOOM) * 3) * 0.045 : 0) + (t > THUD ? Math.exp(-(t - THUD) * 2.5) * 0.035 : 0), s1 = shake * Math.sin(t * 57), s2 = shake * Math.sin(t * 43 + 1);
    if (t < CUT) { cam.fov = 40; cam.position.set(-1.25 + t * 0.012 + s1, 1.55 + s2, 3.75 - t * 0.01); cam.lookAt(CH.x + 0.15, 1.05 + 0.2 * smooth(STAND, CUT, t), CH.z); }
    else { cam.fov = 55; cam.position.set(1.15 + 0.03 * Math.sin(t * 0.5) + s1, 1.85 + 0.02 * Math.sin(t * 0.7) + s2, 0.2 + (t - CUT) * 0.02); cam.lookAt(-0.4, 1.6, 10); }
    cam.updateProjectionMatrix();
  };
  return {scene, cam, tick, look: {barrel: 0.02, split: 0.0008, sat: 0.9, vig: 0.75, grain: 0.035, tint: new THREE.Vector3(1, 1, 1.02)}, bloom: [0.7, 0.6, 0.8] as [number, number, number], exposure: 1.0};
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** A county sheriff's cruiser (a full-size sedan, black with white doors), 5.1 m long, nose toward +z, wheels on y = 0.
 * Returns the group and the parts that light up: the bar (red/blue), headlights and the door decal. */
export const cruiser = () => {
  const g = new THREE.Group(), black = new THREE.MeshPhysicalMaterial({color: '#08090b', roughness: 0.25, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.08}),
    white = new THREE.MeshPhysicalMaterial({color: '#d8dade', roughness: 0.3, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1}),
    glassM = new THREE.MeshPhysicalMaterial({color: '#05070a', roughness: 0.05, metalness: 0.4, clearcoat: 1}), tyre = new THREE.MeshStandardMaterial({color: '#0c0c0c', roughness: 0.9}), rim = new THREE.MeshStandardMaterial({color: '#8a8d92', metalness: 0.9, roughness: 0.3});
  const rb = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, r = 0.08) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  rb(1.9, 0.62, 5.1, black, 0, 0.62, 0, 0.16); // lower body
  rb(1.92, 0.5, 2.2, white, 0, 0.66, -0.15, 0.1); // white doors band
  const cab = rb(1.6, 0.55, 2.5, glassM, 0, 1.2, -0.35, 0.18); cab.scale.set(1, 1, 1);
  rb(1.62, 0.06, 1.6, black, 0, 1.49, -0.4, 0.03); // roof
  const bar = new THREE.Group(); bar.position.set(0, 1.56, -0.2); g.add(bar);
  const lens = (c: string, x: number) => { const m = new THREE.MeshStandardMaterial({color: '#111', emissive: c, emissiveIntensity: 0, roughness: 0.3}); const o = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.1, 0.28, 3, 0.04), m); o.position.x = x; bar.add(o); return m; };
  const red = lens('#ff1020', 0.33), blue = lens('#1040ff', -0.33);
  for (const [x, z] of [[-0.86, 1.55], [0.86, 1.55], [-0.86, -1.6], [0.86, -1.6]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 24).rotateZ(Math.PI / 2), tyre); w.position.set(x, 0.36, z); g.add(w); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.27, 16).rotateZ(Math.PI / 2), rim); h.position.copy(w.position); g.add(h); }
  const hlM = new THREE.MeshStandardMaterial({color: '#222', emissive: '#fff4e0', emissiveIntensity: 0}); for (const x of [-0.65, 0.65]) { const o = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.14, 0.05, 2, 0.02), hlM); o.position.set(x, 0.78, 2.56); g.add(o); }
  // door decal: a gold star and the department name (made up), on the driver's door (left side, -x)
  const decal = canvasTex(512, 256, (x) => { x.clearRect(0, 0, 512, 256); x.fillStyle = '#c9a24a'; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 34 : 80, a = (i / 10) * Math.PI * 2 - Math.PI / 2; x.lineTo(110 + r * Math.cos(a), 128 + r * Math.sin(a)); } x.fill(); x.fillStyle = '#0b1a3a'; x.font = 'bold 54px Georgia, serif'; x.fillText('SANGRE', 210, 112); x.fillText('COUNTY', 210, 166); x.font = 'bold 34px Georgia, serif'; x.fillText('SHERIFF', 214, 210); });
  const door = new THREE.Group(); door.position.set(-0.96, 0, 0.95); g.add(door); // hinged at its front edge; rotation.y > 0 swings it out
  const panel = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.5, 1.15, 3, 0.02), white); panel.position.set(-0.01, 0.66, -0.58); panel.castShadow = true; door.add(panel);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 1.0), glassM); pane.position.set(0.12, 1.15, -0.55); pane.rotation.z = 0.18; door.add(pane);
  const dec = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5), new THREE.MeshStandardMaterial({map: decal, transparent: true, roughness: 0.4})); dec.rotation.y = -Math.PI / 2; dec.position.set(-0.045, 0.68, -0.58); door.add(dec);
  const chrome = new THREE.MeshStandardMaterial({color: '#1a1b1e', metalness: 0.8, roughness: 0.35}), steel = new THREE.MeshStandardMaterial({color: '#0d0e10', metalness: 0.6, roughness: 0.5});
  rb(1.95, 0.22, 0.18, steel, 0, 0.5, 2.6, 0.06); rb(1.95, 0.22, 0.18, steel, 0, 0.5, -2.6, 0.06); // bumpers
  rb(1.2, 0.2, 0.04, chrome, 0, 0.8, 2.56, 0.02); // grille
  for (const x of [-0.42, 0.42]) rb(0.07, 0.62, 0.07, steel, x, 0.62, 2.82, 0.02); rb(1.0, 0.07, 0.07, steel, 0, 0.88, 2.82, 0.02); rb(1.0, 0.07, 0.07, steel, 0, 0.48, 2.82, 0.02); // push bar
  for (const x of [-0.42, 0.42]) rb(0.06, 0.06, 0.3, steel, x, 0.68, 2.68, 0.02);
  const tlM = new THREE.MeshStandardMaterial({color: '#300', emissive: '#ff1a10', emissiveIntensity: 1.5}); for (const x of [-0.68, 0.68]) { const o = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.13, 0.05, 2, 0.02), tlM); o.position.set(x, 0.8, -2.56); g.add(o); }
  for (const x of [-0.96, 0.96]) { rb(0.14, 0.1, 0.18, black, x + Math.sign(x) * 0.06, 1.1, 0.95, 0.03); rb(0.05, 0.3, 0.05, steel, x * 0.86, 1.2, 0.98, 0.02); } // mirrors, A-pillars
  for (const x of [-0.82, 0.82]) rb(0.05, 0.42, 0.06, black, x, 1.2, -0.35, 0.02); // B-pillars
  rb(0.12, 0.12, 0.2, chrome, -0.95, 1.18, 0.75, 0.04); // the pillar spotlight
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.8), steel); ant.position.set(0.4, 1.9, -1.4); g.add(ant);
  const lights = (on: number, t: number) => { const ph = Math.floor(t * 5) % 2; red.emissiveIntensity = on * (ph ? 25 : 1); blue.emissiveIntensity = on * (ph ? 1 : 25); };
  return {g, hlM, lights, bar, door};
};

/** Shot 5: by the cruiser in the driveway. James comes out and gets in; the light bar flicks on. Close on the driver's door. */
export const drive = (A: Assets) => {
  const scene = new THREE.Scene(); scene.environment = A.sky; scene.environmentIntensity = 0.25; scene.background = new THREE.Color('#04060b'); scene.fog = new THREE.FogExp2('#06080e', 0.02);
  const C = cruiser(); C.g.rotation.y = Math.PI / 2; scene.add(C.g); // nose to +x, driver's door facing us (+z)
  const gravel = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#2b2824', roughness: 0.95})); gravel.receiveShadow = true; scene.add(gravel);
  const porchL = new THREE.PointLight('#ffb466', 30, 30, 2); porchL.position.set(-6, 3, -4); porchL.castShadow = true; porchL.shadow.mapSize.set(1024, 1024); porchL.shadow.bias = -0.002; porchL.shadow.normalBias = 0.03; scene.add(porchL);
  const glowL = new THREE.DirectionalLight('#ff8a40', 0.5); glowL.position.set(10, 3, -8); scene.add(glowL); // the far fire glow, behind the car
  const bar = [new THREE.PointLight('#ff1020', 0, 14, 2), new THREE.PointLight('#1040ff', 0, 14, 2)]; bar[0].position.set(0, 1.9, -0.33); bar[1].position.set(0, 1.9, 0.33); scene.add(...bar);
  const JAt = new THREE.Vector3(-2.6, 0, 1.6), J = man(A, 'walk', JAt, Math.PI, '#e8cba4', 1, 0, true), arms = walkArms(J.bone); scene.add(J.o);
  const cam = new THREE.PerspectiveCamera(50, 9 / 16, 0.05, 500);
  const tick = (t: number) => {
    JAt.x = -2.8 + 2.6 * smooth(0, 2.3, t); JAt.z = 1.6 - 1.0 * smooth(2.9, 3.7, t); arms.restore(); J.tick(Math.min(t, 3.6)); arms.pose(); J.o.position.y = -0.45 * smooth(3.0, 3.7, t); J.o.visible = t < 3.9; // up to the door, then in behind it
    C.door.rotation.y = 1.15 * smooth(2.1, 2.7, t);
    const on = smooth(5.2, 5.25, t); C.lights(on, t); const ph = Math.floor(t * 5) % 2; bar[0].intensity = on * (ph ? 40 : 2); bar[1].intensity = on * (ph ? 2 : 40);
    C.hlM.emissiveIntensity = smooth(4.8, 4.9, t) * (t < 2.9 ? 30 : 7);
    if (t < 2.9) { cam.position.set(-0.6 + t * 0.05, 1.15, 5.0 - t * 0.05); cam.lookAt(0.2, 0.85, 0.9); } // he walks up and opens the door
    else { J.o.visible = false; C.door.rotation.y = 0; cam.position.set(3.9 - (t - 2.9) * 0.05, 1.1, 3.6 - (t - 2.9) * 0.05); cam.lookAt(1.2, 0.95, 0.2); } // cut: the nose of the car, door shut (we hear it), headlights then the bar come on
  };
  return {scene, cam, tick, look: {barrel: 0.02, split: 0.0008, sat: 0.9, vig: 0.75, grain: 0.035, tint: new THREE.Vector3(1, 1, 1.02)}, bloom: [0.6, 0.5, 0.85] as [number, number, number], exposure: 1.0};
};
