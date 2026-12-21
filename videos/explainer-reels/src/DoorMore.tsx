import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {Stage, type Shot, type World} from './engine/Stage';
import {mix, smooth} from './engine/surfaces';
import type {V3} from './engine/kit';
import {blizzard, CABIN, outside, paint} from './door/cabin';
import {H, house, IN, M, man, revolver, STAND, type Pose} from './door/house';
import {AIM, at, blend, CREEP, DOOR_SPOT, FACE_BED, FACE_DOOR, look, LOW_GUN, PI, SIT, walk} from './Door';

/** Don't Open the Door, parts 2 and 3. Same cabin, same rules (research/STORY-BIBLE.md): the front door is screen-left,
 * nothing outside the door is ever shown, cuts pair a face with what it hears. Times are each part's words.json. */
export const PARTS = {2: {end: 56.4, total: 60.4}, 3: {end: 49.6, total: 53.4}} as const;

/** The same rolling snow the outside ground is built from (cabin.ts), so prints and the truck sit on it. */
const groundY = (x: number, z: number) => Math.min(1, Math.hypot(x, z) / 12) * (Math.sin(x * 0.35) * Math.cos(z * 0.28) * 0.35 + Math.sin(x * 0.11 + z * 0.17) * 0.6) - 0.02;
const ball = (r: number, m: THREE.Material, p: V3, s: V3 = [1, 1, 1]) => { const k = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); k.position.set(...p); k.scale.set(...s); k.castShadow = k.receiveShadow = true; return k; };
const box = (m: THREE.Material, w: number, h: number, d: number, p: V3, rot: V3 = [0, 0, 0]) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(...p); k.rotation.set(...rot); k.castShadow = k.receiveShadow = true; return k; };

const BENCH: [number, number] = [2.35, 0.45]; // x, top height; runs along z beside the stove, facing the front door
const sitAt = (z: number, extra: Partial<Pose> = {}): Pose => ({...SIT, x: BENCH[0] + 0.05, z, yaw: FACE_DOOR, hip: 0.5, ...extra});
const IN_BED: Pose = {...STAND, x: 5.95, z: -5.95, yaw: 0, hip: 0.6, lean: 0.06, legs: [[-1.5, 0.05], [-1.5, 0.05]], arms: [[-0.45, 0.12, -0.9], [-0.45, -0.12, -0.9]], head: [1.15, 0]};
const CARRY: Pose = {...STAND, arms: [[-1.0, 0.12, -1.0], [-1.0, -0.12, -1.0]]};
const GUN_KNEE: Pose['arms'] = [[-0.5, 0.15, -0.8], [-0.95, -0.05, -0.55]];

const build = (part: 2 | 3) => (): World => {
  const scene = new THREE.Scene(), snow = blizzard(), out = outside(), inn = house(), him = man(), gun = revolver();
  const her = man({shirt: paint('#7d5f93'), hair: M.hair2, woman: true});
  scene.add(out, snow.pts, inn.g); inn.g.add(him.root, her.root); inn.wife.visible = false;

  // inside: a bench by the stove, an empty wood box, the clock, a frosted bedroom window with the marks of tapping fingers
  const wood = paint('#6e4a30'), extra = new THREE.Group(); inn.g.add(extra);
  extra.add(box(wood, 0.42, 0.06, 1.6, [BENCH[0], BENCH[1], 0.4]), ...[-0.3, 1.1].map((z) => box(wood, 0.36, BENCH[1], 0.07, [BENCH[0], BENCH[1] / 2, z])));
  extra.add(box(wood, 0.5, 0.05, 0.4, [2.95, 0.03, -0.45]), ...[[2.72, 0], [3.18, 0]].map(([x]) => box(wood, 0.04, 0.3, 0.4, [x, 0.17, -0.45])), box(wood, 0.5, 0.3, 0.04, [2.95, 0.17, -0.63]), box(wood, 0.5, 0.3, 0.04, [2.95, 0.17, -0.27]));
  extra.add(box(paint('#8a6a4c'), 0.12, 0.03, 0.05, [2.9, 0.07, -0.5], [0, 0.6, 0]), box(paint('#8a6a4c'), 0.09, 0.02, 0.04, [3.02, 0.07, -0.4], [0, -0.4, 0])); // bark scraps: the box is empty
  const clock = new THREE.Group(), dial = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 40), M.white), rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 10, 40), M.black);
  dial.rotation.x = PI / 2; clock.add(dial, rim);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, k = box(M.black, 0.014, i % 3 ? 0.03 : 0.05, 0.01, [Math.sin(a) * 0.165, Math.cos(a) * 0.165, 0.02], [0, 0, -a]); clock.add(k); }
  const hand = (len: number, w: number) => { const g = new THREE.Group(), k = box(M.black, w, len, 0.012, [0, len / 2 - 0.02, 0.03]); g.add(k); clock.add(g); return g; };
  const hourHand = hand(0.1, 0.022), minHand = hand(0.15, 0.014);
  clock.position.set(1.25, 1.85, -2.5); extra.add(clock);
  const setClock = (h: number, m: number) => { minHand.rotation.z = -(m / 60) * 2 * PI; hourHand.rotation.z = -((h % 12) + m / 60) / 12 * 2 * PI; };
  const frost = paint('#0b1426', 0.2, '#4f6fae', 0.55), pane = box(frost, 0.02, 1.0, 1.2, [6.97, 1.4, -5.3]);
  extra.add(pane, box(M.frame, 0.06, 1.0, 0.05, [6.95, 1.4, -5.3]), box(M.frame, 0.06, 0.05, 1.2, [6.95, 1.4, -5.3]));
  for (let i = 0; i < 4; i++) extra.add(ball(0.022, paint('#b8cdf0', 0.3, '#9fb8e8', 0.6), [6.955, 1.52 - i * 0.03 * (i % 2), -5.55 + i * 0.05], [0.2, 1.3, 1]));
  // her blankets: an armful in the hall, then around her shoulders
  const armful = box(M.quilt, 0.46, 0.22, 0.32, [0, 1.12, 0.3]), shawl = ball(0.3, M.quilt, [0, 0.98, -0.1], [1.1, 0.85, 0.85]);
  her.root.add(armful, shawl);
  const bedQuilt = ball(1, M.quilt, [5.95, 0.6, -5.2], [0.42, 0.15, 0.75]); extra.add(bedQuilt);
  const breath = ball(0.06, new THREE.MeshBasicMaterial({color: '#dfe8ff', transparent: true, opacity: 0, depthWrite: false}), [0, 0, 0]); breath.castShadow = false; inn.g.add(breath);

  // outside: the buried truck, footprints that start from nothing, and the plow far off on the road
  const ext = new THREE.Group(); out.add(ext);
  const red = paint('#c0402f'), glassM = paint('#101722', 0.2), snowM = paint('#eef4ff', 0.75), [tx, tz] = [6.2, 7.4], ty = groundY(tx, tz);
  ext.add(box(red, 2.1, 1.1, 1.8, [tx, ty + 0.95, tz]), box(red, 1.6, 0.8, 1.8, [tx + 1.6, ty + 0.75, tz]), box(glassM, 0.05, 0.5, 1.5, [tx - 1.07, ty + 1.3, tz]));
  ext.add(ball(1, snowM, [tx + 0.6, ty, tz], [2.6, 0.95, 1.6]), ball(1, snowM, [tx + 0.2, ty + 1.55, tz], [1.1, 0.16, 0.95]), ball(1, snowM, [tx + 1.7, ty + 1.15, tz], [0.9, 0.15, 0.95]));
  const prints = new THREE.Group(), printM = paint('#9fb0cc', 0.95), [p0, p1] = [[-10.6, 3.8], [-5.45, 1.0]];
  for (let i = 0; i < 16; i++) {
    const k = i / 15, x = mix(p0[0], p1[0], k), z = mix(p0[1], p1[1], k), dir = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]), side = (i % 2 ? 1 : -1) * 0.13;
    const px = x + Math.cos(dir) * side, pz = z - Math.sin(dir) * side, m = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.03, 16), printM);
    m.scale.set(1, 1, 2.1); m.rotation.y = dir; m.position.set(px, groundY(px, pz) + 0.005, pz); m.receiveShadow = true; prints.add(m);
  }
  ext.add(prints); const truckLight = new THREE.PointLight('#a9bcff', 14, 12, 1.4); truckLight.position.set(tx + 2.5, ty + 3, tz + 3); ext.add(truckLight);
  const plow = new THREE.Group(), beacon = new THREE.PointLight('#ffa21a', 0, 30, 1.2), lights = new THREE.SpotLight('#fff2cc', 0, 60, 0.5, 0.5, 1.2);
  for (const s of [-0.7, 0.7]) plow.add(ball(0.16, paint('#fff6dd', 0.3, '#fff2c8', 6), [s, 1.1, 0]));
  const amber = ball(0.14, paint('#ffb43a', 0.3, '#ffa21a', 0), [0, 2.3, -0.3]); plow.add(amber, beacon);
  lights.position.set(0, 1.1, 0); lights.target.position.set(10, 0, -10); plow.add(lights, lights.target);
  beacon.position.set(0, 2.6, 0); plow.position.set(-17, groundY(-17, 22), 22); ext.add(plow);

  // headlights and the amber beacon reaching in through the front window
  const sweep = new THREE.SpotLight('#fff0c8', 0, 16, 0.32, 0.6, 1.1), blink = new THREE.SpotLight('#ffa21a', 0, 16, 0.5, 0.7, 1.1);
  inn.g.add(sweep, sweep.target, blink, blink.target);

  const v = new THREE.Vector3(), local = (o: THREE.Object3D, up = 0): V3 => { o.getWorldPosition(v); return [v.x - IN[0], v.y - IN[1] + up, v.z - IN[2]]; };
  const room = (key: number, env: number, dark = false): Partial<Shot> => ({fog: dark ? '#06080d' : '#0b0f18', haze: 0.02, key, env});
  const night: Partial<Shot> = {fog: '#141c33', haze: 0.4, key: 0.04, env: 0.25};
  const face = (o: {head: THREE.Object3D}, off: V3, fov = 34, r: Partial<Shot> = room(0.05, 0.3)) => { const h = local(o.head, 0.17), z = 1.75; return look([h[0] + off[0] * z, h[1] + off[1] * z, h[2] + off[2] * z], h, fov, true, r); };
  const holdGun = (yes: boolean) => { if (yes) { him.rightHand.add(gun.g); gun.g.position.set(0, -0.02, 0.02); gun.g.rotation.set(PI / 2, 0, 0); } else gun.g.removeFromParent(); };
  const lightsOn = (lamp: boolean, tv: boolean, fire: number) => {
    inn.lamp.intensity = lamp ? 6 : 0; (inn.lampHead.material as THREE.MeshStandardMaterial).emissiveIntensity = lamp ? 1.2 : 0;
    inn.screen.visible = tv; inn.tvLight.visible = tv; M.fire.emissiveIntensity = 3 * fire; M.fire.emissive.setRGB(1, mix(0.12, 0.48, Math.min(1, fire)), mix(0.0, 0.1, Math.min(1, fire))); inn.fire.intensity *= fire;
  };

  /** Part 2: the knocking moves to her window; she is awake; the password; two voices. */
  const two = (t: number): Shot => {
    // him
    let p: Pose;
    if (t < 6.2) p = {...at(AIM, ...DOOR_SPOT, FACE_DOOR), head: [mix(0, -0.9, smooth(4.4, 5.2, t)), 0.05]};
    else if (t < 9.8) { const k = smooth(7.2, 9.8, t); p = walk(at(LOW_GUN, mix(DOOR_SPOT[0], 2.6, k), mix(DOOR_SPOT[1], -2.3, k), mix(FACE_DOOR, 2 * PI + PI, smooth(6.2, 7.4, t))), (t - 7.2) * 2, 0.3 * smooth(6.8, 7.3, t)); }
    else if (t < 12.6) { const k = smooth(9.8, 11.9, t); p = walk(at(LOW_GUN, 2.6, mix(-2.3, -5.2, k), mix(PI, FACE_BED, smooth(11.6, 12.4, t))), (t - 9.8) * 2, 0.3 * (1 - smooth(12.0, 12.5, t))); if (t > 11.9) { const q = smooth(11.9, 12.6, t); p = {...p, x: mix(2.6, 4.35, q), z: mix(-5.2, -5.35, q)}; } }
    else if (t < 38.6) p = {...at(LOW_GUN, 4.35, -5.35, FACE_BED), lean: 0.08, head: [mix(0, -0.15, smooth(23, 24, t)), 0.02]};
    else p = sitAt(0.55, {arms: GUN_KNEE, head: [t > 44.9 ? mix(0, -1.05, smooth(45.0, 45.6, t)) : 0, 0.02]});
    if (t > 50.6) { const k = smooth(50.6, 51.6, t); p = blend(sitAt(0.55, {arms: GUN_KNEE, head: [-1.05, 0]}), at({...LOW_GUN, head: [0, 0]}, 0.6, -0.4, FACE_DOOR), k); p.head = [Math.sin((t - 51) * 1.6) * 0.9 * smooth(51.4, 52, t), 0.04]; }
    him.rightHand.children[0].visible = true; him.set(p); holdGun(true); gun.set(t < 2.4 ? 1 : 1 - smooth(2.4, 3.2, t));
    // her
    let q: Pose = {...IN_BED, head: [t < 16.2 ? 1.15 : mix(1.15, -1.05, smooth(16.2, 16.9, t)), 0.03]};
    if (t > 26.5) q = {...q, yaw: mix(0, -0.85, smooth(26.5, 27.6, t)), lean: 0.2, head: [-0.25, 0.04], arms: [[-1.1, -0.1, -0.5], [-0.6, -0.12, -0.9]]};
    if (t > 38.6) q = sitAt(-0.3, {head: [0.2, 0.05]});
    if (t > 42.3) { const k = smooth(42.6, 44.0, t); q = blend(sitAt(-0.3), walk(at(STAND, mix(2.3, 2.6, k), mix(-0.6, -3.4, k), mix(FACE_DOOR, PI, smooth(42.6, 43.0, t))), (t - 42.6) * 1.8, 0.25), smooth(42.3, 42.8, t)); }
    her.set(q); her.root.visible = t < 44.1; armful.visible = false; shawl.visible = t > 38.6; bedQuilt.visible = t < 38.6;
    inn.flicker(t); lightsOn(true, true, 1); setClock(1, 52);
    inn.front.rotation.y = -PI / 2; inn.bedDoor.rotation.y = PI / 2 - 1.25; inn.sliver.intensity = 0;
    const outdoors = t >= 34.4 && t < 37.0; out.visible = outdoors; snow.pts.visible = outdoors; inn.g.visible = !outdoors; ext.visible = outdoors; plow.visible = false;
    inn.g.updateMatrixWorld(true);

    if (t < 2.32) { const g = local(gun.g), k = smooth(0, 2.3, t), qq = new THREE.Quaternion(); gun.g.getWorldQuaternion(qq); const side = new THREE.Vector3(1, 0, 0).applyQuaternion(qq), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(qq), d = mix(0.3, 0.27, k); him.rightHand.children[0].visible = false;
      return look([g[0] - side.x * d - fwd.x * 0.04, g[1] - side.y * d - 0.03, g[2] - side.z * d - fwd.z * 0.04], [g[0] + fwd.x * 0.03, g[1] + fwd.y * 0.03, g[2] + fwd.z * 0.03], 30, true, room(0.08, 0.35)); }
    if (t < 4.3) { const k = smooth(2.3, 4.3, t); return look([mix(-0.55, -0.85, k), 1.6, H.doorZ - 1.0], [-3.5, 1.1, H.doorZ + 0.1], 46, true, room(0.05, 0.3)); }
    if (t < 6.2) return face(him, [-0.4, 0, 0.6], 34);
    if (t < 9.8) return look([-1.6, 1.85, 2.3], [1.4, 0.95, -1.6], 60, true, room(0.1, 0.35));
    if (t < 12.4) return look([2.6, 1.55, -1.7], [2.6, 1.0, -6.0], 44, true, room(0.03, 0.25, true));
    if (t < 16.0) { const k = smooth(12.4, 16, t); return look([mix(4.9, 5.0, k), 1.6, mix(-3.6, -3.75, k)], [5.9, 0.95, -5.9], 48, true, room(0.04, 0.25, true)); }
    if (t < 19.0) return face(her, [-0.72, 0, 0.32], 32, room(0.03, 0.22, true));
    if (t < 21.2) { const k = smooth(19, 21.2, t); return look([mix(6.0, 6.45, k), 1.45, -5.15], [6.98, 1.45, -5.4], 40, true, room(0.03, 0.2, true)); }
    if (t < 23.0) return look([3.4, 1.7, -4.3], [5.4, 0.9, -5.7], 50, true, room(0.04, 0.25, true));
    if (t < 26.6) { const k = smooth(23, 26.6, t); return face(him, [mix(0.8, 0.62, k), -0.02, 0.4], 34, room(0.03, 0.22, true)); }
    if (t < 31.5) return face(her, [-0.85, 0.15, 0.45], 36, room(0.03, 0.22, true));
    if (t < 34.4) { const k = smooth(31.5, 34.4, t); return face(her, [-mix(0.7, 0.55, k), 0, 0.22], 30, room(0.03, 0.22, true)); }
    if (t < 37.0) { snow.move(t, [tx, 2, tz], [16, 8, 14], 6); return look([tx - 3.8, 2.4, tz + 3.6], [tx + 0.4, 1.0, tz], 42, false, night); }
    if (t < 39.0) { const k = smooth(37, 39, t); return look([1.25, 1.85, mix(-1.75, -1.95, k)], [1.25, 1.85, -2.5], 36, true, room(0.08, 0.35)); }
    if (t < 44.0) return look([-0.7, 1.15, 0.5], [2.35, 0.85, 0.1], 52, true, room(0.06, 0.3));
    if (t < 47.0) return face(him, [-0.78, 0, 0.12], 34, room(0.05, 0.3));
    if (t < 48.6) return look([2.6, 1.5, -1.5], [2.6, 1.0, -6.0], 44, true, room(0.03, 0.25, true));
    if (t < 51.2) { const k = smooth(48.6, 51.2, t); return look([mix(-1.2, -2.0, k), 1.1, H.doorZ - 0.2], [-3.5, 1.1, H.doorZ], 46, true, room(0.05, 0.3)); }
    if (t < 53.4) return face(him, [-0.75, 0, -0.2], 34);
    const k = smooth(53.4, 56.4, t); return look([mix(-2.6, -2.3, k), 1.0, mix(2.15, 1.85, k)], [1.6, 1.1, -2.2], 48, true, room(0.06, 0.3));
  };

  /** Part 3: the question, the laugh, the long wait, the plow, the footprints. */
  const three = (t: number): Shot => {
    let p: Pose;
    if (t < 16) p = {...at(LOW_GUN, 0.6, -0.4, FACE_DOOR), head: [t < 3.3 ? Math.sin(t * 1.6) * 0.9 : t < 8.6 ? mix(0, -0.95, smooth(6.2, 6.7, t)) : mix(-0.95, 0, smooth(8.6, 9.2, t)), 0.04]};
    else if (t < 34.8) p = sitAt(0.3, {arms: [[-0.4, 0.85, -1.2], GUN_KNEE[1]], head: [t > 28.6 && t < 33 ? 0.45 : t > 33.2 ? mix(0, -0.6, smooth(33.4, 34, t)) : 0, 0.05]});
    else { const k = smooth(36.4, 40.0, t); p = walk(at(LOW_GUN, mix(2.2, -2.95, k), mix(0.3, 2.1, k), FACE_DOOR), (t - 36.4) * 1.9, 0.28 * smooth(36.2, 36.6, t) * (1 - smooth(39.6, 40.1, t))); if (t > 40.1) p = {...at(LOW_GUN, -2.95, 2.1, FACE_DOOR), lean: 0.12, head: [t > 47.2 ? mix(0, 0.9, smooth(47.4, 48.2, t)) : 0, 0.05]}; }
    him.set(p); holdGun(true); gun.set(0);
    let q: Pose;
    if (t < 16) { const k = smooth(6.2, 8.4, t); q = walk(at(CARRY, 2.6, mix(-5.4, -4.3, k), 0), (t - 6.2) * 1.6, 0.22 * (1 - smooth(8.0, 8.5, t))); }
    else q = sitAt(1.0, {head: [t > 28.6 && t < 33 ? -0.5 : t > 33.2 ? mix(0, -0.9, smooth(33.6, 34.2, t)) : -0.2, 0.08], lean: t > 28.6 && t < 33 ? 0.25 : 0.1});
    her.set(q); her.root.visible = t > 6.1; armful.visible = t < 16; shawl.visible = t >= 16; bedQuilt.visible = false;
    inn.flicker(t); const coals = t < 21.3 ? 0.8 : mix(0.8, 0.15, smooth(21.4, 22.6, t)); lightsOn(false, false, coals); setClock(t < 20 ? 2 : 4, t < 20 ? 31 : 0);
    inn.front.rotation.y = -PI / 2; inn.bedDoor.rotation.y = PI / 2 - 1.25; inn.sliver.intensity = 0;
    inn.under.intensity = t > 13.1 && t < 15.4 ? 1.2 * (0.25 + 0.75 * Math.abs(Math.sin((t - 13.1) * 5))) : 1.2; // something shifts its weight outside the door
    // breath in the cold
    const bp = (t - 23.9) % 1.6, mouth = local(him.head, 0.12); breath.visible = t > 23.9 && t < 25.6;
    if (breath.visible) { breath.position.set(mouth[0] - 0.12 - bp * 0.25, mouth[1] + bp * 0.05, mouth[2]); breath.scale.setScalar(0.3 + bp * 0.7); (breath.material as THREE.MeshBasicMaterial).opacity = 0.2 * Math.max(0, 1 - bp / 1.1); }
    // the plow arrives at 33.1: lights through the front window, the beacon turning
    const lit = smooth(33.1, 33.8, t), turn = Math.max(0, Math.sin(t * 5.2)) ** 3;
    sweep.intensity = 220 * lit; sweep.position.set(mix(-1.4, -0.4, smooth(33.1, 37, t)), 1.4, 2.45); sweep.target.position.set(mix(3.0, -3.0, smooth(33.1, 37, t)), 1.1, -2.6);
    blink.intensity = 90 * lit * turn; blink.position.set(-0.9, 1.6, 2.45); blink.target.position.set(-0.5, 1.2, -2.6);
    beacon.intensity = 40 * turn; (amber.material as THREE.MeshStandardMaterial).emissiveIntensity = 6 * turn; lights.intensity = 80; plow.visible = true;
    const outdoors = t >= 42.8 && t < 47.0; out.visible = outdoors; snow.pts.visible = outdoors; inn.g.visible = !outdoors; ext.visible = outdoors;
    inn.g.updateMatrixWorld(true);

    if (t < 3.1) { const k = smooth(0, 3.1, t); return look([mix(-2.45, -2.25, k), 1.0, mix(2.0, 1.8, k)], [1.6, 1.1, -2.2], 48, true, room(0.04, 0.25)); }
    if (t < 6.2) return face(him, [-0.75, 0, -0.2], 34, room(0.04, 0.25));
    if (t < 8.6) return look([2.6, 1.5, -1.5], [2.6, 1.0, -6.0], 44, true, room(0.03, 0.25, true));
    if (t < 12.3) { const k = smooth(8.6, 12.3, t); return look([mix(-0.9, -1.6, k), 1.1, H.doorZ - 0.3], [-3.5, 1.1, H.doorZ], 46, true, room(0.03, 0.22)); }
    if (t < 15.6) { const k = smooth(12.3, 15.6, t); return look([mix(-2.4, -2.75, k), 0.75, H.doorZ - 0.45], [-3.5, 0.55, H.doorZ], 46, true, room(0.03, 0.22)); }
    if (t < 17.6) return face(him, [-0.7, 0, 0.2], 32, room(0.03, 0.22));
    if (t < 21.2) { const k = smooth(17.6, 21.2, t); return look([mix(0.3, 0.6, k), 0.95, 0.65], [2.35, 0.85, 0.6], 44, true, room(0.03, 0.2, true)); }
    if (t < 22.4) return look([1.25, 1.85, -2.05], [1.25, 1.85, -2.5], 36, true, room(0.03, 0.2, true));
    if (t < 23.8) { const k = smooth(22.4, 23.8, t); return look([mix(1.45, 1.6, k), 0.85, mix(-0.55, -0.65, k)], [2.85, 0.45, -1.4], 40, true, room(0.02, 0.15, true)); }
    if (t < 25.6) return face(him, [-0.7, 0, -0.45], 34, room(0.02, 0.15, true));
    if (t < 27.0) return look([2.4, 0.95, -0.25], [2.95, 0.1, -0.45], 40, true, room(0.02, 0.15, true));
    if (t < 28.6) return look([-1.3, 1.0, H.doorZ - 0.4], [-3.5, 1.0, H.doorZ], 46, true, room(0.02, 0.15, true));
    if (t < 33.0) { const k = smooth(28.6, 33, t); return look([mix(0.55, 0.8, k), 1.15, 0.7], [2.4, 1.05, 0.65], 40, true, room(0.02, 0.15, true)); }
    if (t < 36.4) return look([3.25, 1.95, 2.45], [-1.6, 0.95, -0.6], 70, true, room(0.04, 0.2, true));
    if (t < 41.4) return look([2.6, 1.9, -1.9], [-2.0, 1.0, 1.4], 62, true, room(0.04, 0.2, true));
    if (t < 42.8) { const k = smooth(41.4, 42.8, t); return look([mix(-1.3, -1.6, k), 1.7, mix(1.1, 1.3, k)], [-3.6, 1.35, 2.4], 46, true, room(0.04, 0.2, true)); }
    if (t < 45.2) { snow.move(t, [-6.5, 2, 2], [10, 6, 10], 3); const k = smooth(42.8, 45.2, t); return look([mix(-9.6, -9.2, k), 2.0, 6.8], [-5.2, 0.7, 1.2], 44, false, night); }
    if (t < 47.0) { snow.move(t, [-8, 3, 3], [16, 8, 16], 3); const k = smooth(45.2, 47, t); return look([-3.6, mix(7.2, 7.8, k), -1.8], [-9.6, 0.0, 4.2], 46, false, night); }
    return face(him, [-0.62, 0, 0.32], 32, room(0.04, 0.2, true));
  };

  const update = (t: number): Shot => (part === 2 ? two : three)(t);
  void CABIN; void CREEP;
  return {scene, update};
};

export const DoorMore: React.FC<{part: 2 | 3; blur: number}> = ({part, blur}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig(), t = frame / fps, b = React.useMemo(() => build(part), [part]);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {t < PARTS[part].end && <Stage t={t} fps={fps} width={width} height={height} build={b} blur={blur} />}
    </AbsoluteFill>
  );
};
