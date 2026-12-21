import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {Stage, type Shot, type World} from './engine/Stage';
import {mix, smooth} from './engine/surfaces';
import type {V3} from './engine/kit';
import {blizzard, outside} from './door/cabin';
import {H, house, IN, man, revolver, STAND, type Pose} from './door/house';

/** Don't Open the Door, part 1. Simple 3D cartoon, second person. Times are the narration's (public/door/words.json).
 * Rules from research/STORY-BIBLE.md: the front door is always screen-left; nothing outside is ever shown; cuts pair his face with what he sees. */
export const END = 48.0, TOTAL = 52.05;

export const deg = 180 / Math.PI, PI = Math.PI;
/** Camera at `from` looking at `to`, as the Stage wants it. `inside` adds the interior's offset. */
export const look = (from: V3, to: V3, fov: number, inside = true, extra: Partial<Shot> = {}): Shot => {
  const o = inside ? IN : [0, 0, 0], d = [from[0] - to[0], from[1] - to[1], from[2] - to[2]], D = Math.hypot(...d);
  return {at: [to[0] + o[0], to[1] + o[1], to[2] + o[2]], dist: D, az: Math.atan2(d[0], d[2]) * deg, el: Math.asin(d[1] / D) * deg, fov, ...extra};
};
export const blend = (a: Pose, b: Pose, k: number): Pose => ({
  x: mix(a.x, b.x, k), z: mix(a.z, b.z, k), yaw: mix(a.yaw, b.yaw, k), hip: mix(a.hip, b.hip, k), lean: mix(a.lean, b.lean, k),
  legs: [0, 1].map((i) => [mix(a.legs[i][0], b.legs[i][0], k), mix(a.legs[i][1], b.legs[i][1], k)]) as Pose['legs'],
  arms: [0, 1].map((i) => [0, 1, 2].map((j) => mix(a.arms[i][j], b.arms[i][j], k))) as Pose['arms'],
  head: [mix(a.head[0], b.head[0], k), mix(a.head[1], b.head[1], k)],
});
/** Walking on top of a pose: ph counts steps, amp is the thigh swing. */
export const walk = (p: Pose, ph: number, amp: number): Pose => {
  const s = Math.sin(ph * PI);
  return {...p, hip: p.hip - Math.abs(s) * 0.045 * amp, legs: [[p.legs[0][0] - s * amp, p.legs[0][1] + Math.max(0, s) * amp * 1.4], [p.legs[1][0] + s * amp, p.legs[1][1] + Math.max(0, -s) * amp * 1.4]],
    arms: [[p.arms[0][0] + s * amp * 0.6, p.arms[0][1], p.arms[0][2]], p.arms[1]]};
};
export const at = (p: Pose, x: number, z: number, yaw: number): Pose => ({...p, x, z, yaw});
export const FACE_DOOR = 1.5 * PI, FACE_BACK = PI, FACE_BED = 0.5 * PI, FACE_US = 0;

export const SIT: Pose = {...STAND, x: 0.0, z: 1.3, yaw: PI, hip: 0.55, lean: -0.12, legs: [[-1.5, 1.45], [-1.5, 1.45]], arms: [[-0.55, 0.12, -0.7], [-0.55, -0.12, -0.7]]};
export const CREEP: Pose = {...STAND, hip: 0.86, lean: 0.22, legs: [[-0.12, 0.25], [-0.12, 0.25]], arms: [[-0.35, 0.15, -0.6], [-0.35, -0.15, -0.6]], head: [0, -0.1]};
export const LOW_GUN: Pose = {...CREEP, arms: [[-0.35, 0.15, -0.6], [-0.25, -0.1, -0.35]]};
export const AIM: Pose = {...STAND, hip: 0.88, lean: 0.12, legs: [[-0.25, 0.3], [0.15, 0.15]], arms: [[-1.2, -0.45, -0.5], [-1.45, 0.08, -0.08]], head: [0, 0.05]};
export const DOOR_SPOT: [number, number] = [-2.25, H.doorZ];

/** Where he is and what he is doing at time t: one continuous performance, cut into shots. */
const block = (t: number): Pose => {
  if (t < 8.3) return {...SIT, head: [0, -0.05 + 0.02 * Math.sin(t)]};
  if (t < 13) return {...SIT, lean: mix(-0.12, 0.05, smooth(8.3, 8.8, t)), head: [mix(0, 1.15, smooth(8.4, 9.0, t)), 0.04]};
  if (t < 14) return blend({...SIT, head: [1.15, 0]}, at({...CREEP, head: [0.6, -0.1]}, 0, 0.75, PI + 0.4), smooth(13, 14, t));
  if (t < 17.3) { const k = smooth(14, 17.3, t); return walk(at(CREEP, mix(0, DOOR_SPOT[0], k), mix(0.75, DOOR_SPOT[1], k), mix(PI + 0.4, FACE_DOOR, smooth(14, 15, t))), (t - 14) * 1.5, 0.28 * (1 - smooth(16.8, 17.3, t))); }
  if (t < 22.6) return {...at(CREEP, ...DOOR_SPOT, FACE_DOOR), lean: 0.1, head: [mix(0, -0.5, smooth(21.6, 22.4, t)), 0]};
  if (t < 24.8) { const k = (t - 22.6) / 2.2; return walk(at({...CREEP, lean: 0.12}, 2.6, mix(-3.2, -5.25, k), mix(FACE_BACK, FACE_BED, smooth(24.1, 24.8, t))), (t - 22.6) * 1.6, 0.26 * (1 - smooth(24.3, 24.8, t))); }
  if (t < 37.4) { const reach = smooth(24.8, 25.3, t) * (1 - smooth(26.0, 26.6, t)); return {...at({...CREEP, lean: 0.15}, 2.62, -5.25, FACE_BED), arms: [[mix(-0.35, -1.1, reach), mix(0.15, -0.35, reach), mix(-0.6, -0.4, reach)], [-0.35, -0.15, -0.6]], head: [0, mix(-0.1, 0.05, smooth(26, 27, t))]}; }
  if (t < 39.4) { const k = smooth(37.4, 39.0, t); return walk(at(CREEP, mix(2.3, -0.4, k), mix(-8.4, -8.75, k), mix(FACE_DOOR, 2 * PI + FACE_BACK, smooth(38.6, 39.4, t))), (t - 37.4) * 1.5, 0.26 * (1 - smooth(38.8, 39.3, t))); }
  if (t < 40.6) { const k = smooth(39.4, 39.9, t); return {...at(CREEP, -0.4, -8.75, FACE_BACK), hip: mix(0.86, 0.6, k), lean: mix(0.22, 0.4, k), legs: [[mix(-0.12, -1.2, k), mix(0.25, 1.7, k)], [mix(-0.12, -0.9, k), mix(0.25, 1.4, k)]], arms: [[-0.6, 0.2, -0.6], [mix(-0.35, -0.9, k), -0.05, mix(-0.6, -0.5, k)]], head: [0, 0.25 * k]}; }
  if (t < 42.4) { const k = (t - 40.6) / 1.8; return walk(at(LOW_GUN, 2.6, mix(-7.6, -4.4, k), FACE_US), (t - 40.6) * 1.6, 0.25); }
  const k = smooth(42.6, 44.2, t); return {...blend(at(LOW_GUN, ...DOOR_SPOT, FACE_DOOR), at(AIM, ...DOOR_SPOT, FACE_DOOR), k), x: DOOR_SPOT[0] + 0.004 * Math.sin(t * 9) * k};
};

const build = (): World => {
  const scene = new THREE.Scene(), snow = blizzard(), out = outside(), inn = house(), him = man(), gun = revolver();
  scene.add(out, snow.pts, inn.g); inn.g.add(him.root);
  // the window he looks out of at the porch: a frame right in front of the lens
  const pane = new THREE.Group(), wood = new THREE.MeshStandardMaterial({color: '#2b1c14', roughness: 0.8}), bar = (w: number, h: number, d: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(0, y, z); pane.add(m); };
  bar(0.06, 1.3, 0.06, 1.45, 0); bar(0.06, 0.06, 1.3, 1.45, 0); bar(0.1, 0.14, 1.4, 0.82, 0); bar(0.1, 0.14, 1.4, 2.08, 0); bar(0.1, 1.4, 0.14, 1.45, -0.66); bar(0.1, 1.4, 0.14, 1.45, 0.66);
  pane.position.set(-3.74, 0, 2.1); scene.add(pane);
  const holster = new THREE.Group(); holster.position.set(-0.1, 0.62, -9.2); holster.rotation.set(-PI / 2, 0, 0); inn.g.add(holster);
  const v = new THREE.Vector3(), local = (o: THREE.Object3D, up = 0): V3 => { o.getWorldPosition(v); return [v.x - IN[0], v.y - IN[1] + up, v.z - IN[2]]; };
  const room = (key: number, env: number, dark = false): Partial<Shot> => ({fog: dark ? '#06080d' : '#0b0f18', haze: 0.02, key, env});

  const update = (t: number): Shot => {
    him.set(block(t)); inn.flicker(t); him.rightHand.children[0].visible = true;
    if (t < 39.9) { holster.add(gun.g); gun.g.position.set(0, 0, 0); gun.g.rotation.set(0, 0, 0); } else { him.rightHand.add(gun.g); gun.g.position.set(0, -0.02, 0.02); gun.g.rotation.set(PI / 2, 0, 0); }
    gun.set(smooth(45.7, 46.6, t));
    const knock = [7.3, 7.65, 8.0].reduce((s, k) => s + (t >= k ? Math.exp(-(t - k) * 30) : 0), 0); // knocks rattle the front door
    inn.front.rotation.y = -PI / 2 + knock * 0.012; inn.bedDoor.rotation.y = PI / 2 - 0.45 * smooth(25.0, 26.0, t);
    inn.sliver.intensity = 0;
    const outdoors = t < 3.3 || (t >= 32.6 && t < 37.4);
    out.visible = outdoors; inn.g.visible = !outdoors; pane.visible = false; snow.pts.visible = outdoors;
    inn.g.updateMatrixWorld(true);

    if (t < 3.3) { const k = smooth(0, 3.3, t); snow.move(t, [-2, 3, 6], [30, 14, 30], 7); return {at: [-1.2, 1.5, 0], dist: 22 - 2.5 * k, az: -32 + 2 * k, el: 12 - 3 * k, fov: 32, fog: '#141c33', haze: 1.4, key: 0.06, env: 0.25}; }
    if (t < 4.6) { const k = smooth(3.3, 4.6, t); snow.move(t, [-0.9 + IN[0], 1.4, 3.05 + IN[2]], [3, 3, 0.5], 4); return look([-0.9, 1.5, mix(4.2, 3.95, k)], [-0.2, 1.0, -1], 34, true, room(0.05, 0.3)); }
    if (t < 6.4) { const k = smooth(4.6, 6.4, t), ph: V3 = [H.couch[0] - 1.1, 0.74, H.couch[1] - 0.05]; return look([ph[0] + 0.18, ph[1] + mix(0.42, 0.34, k), ph[2] + 0.22], ph, 30, true, room(0.08, 0.3)); }
    if (t < 7.2) return look([3.25, 1.95, 2.45], [-2.6, 0.95, -0.5], 74, true, room(0.12, 0.35));
    if (t < 8.6) return look([-1.5, 0.45, 1.75], [-3.5, 0.85, H.doorZ], 50, true, room(0.05, 0.3));
    if (t < 13) { const k = smooth(8.6, 13, t); return look([1.35, 1.4, mix(2.5, 2.3, k)], [-1.4, 0.95, 0.75], mix(50, 44, k), true, room(0.1, 0.35)); }
    if (t < 17.3) { const h = local(him.head); return look([h[0] + 1.6, 1.65, h[2] - 0.55], [-3.5, 1.1, H.doorZ + 0.1], 52, true, room(0.08, 0.35)); }
    if (t < 22.6) { const k = smooth(17.3, 22.4, t), h = local(him.head, 0.17); return look([h[0] - mix(0.95, 0.72, k), h[1] - 0.04, h[2] + mix(0.3, 0.18, k)], h, 36, true, room(0.06, 0.3)); }
    if (t < 24.8) return look([2.6, 1.55, -1.7], [2.6, 1.0, -6.4], 44, true, room(0.03, 0.25, true));
    if (t < 25.6) return look([2.15, 1.45, -6.0], [3.1, 1.0, -5.3], 46, true, room(0.03, 0.25, true));
    if (t < 29.4) { const k = smooth(25.6, 29.4, t); return look([mix(2.85, 2.98, k), 1.55, -5.56], [5.7, 0.62, -6.05], 40, true, room(0.02, 0.2, true)); }
    if (t < 32.6) {
      const h = local(him.head, 0.17), k = smooth(29.4, 32.6, t);
      inn.sliver.intensity = 30; inn.sliver.position.set(h[0] + 1.6 + IN[0], h[1] + IN[1], h[2] - 0.25 + IN[2]); inn.sliver.target.position.set(h[0] + IN[0], h[1] + IN[1], h[2] + IN[2]); inn.sliver.target.updateMatrixWorld();
      return look([h[0] + mix(0.85, 0.7, k), h[1] - 0.02, h[2] - mix(0.75, 0.6, k)], h, 34, true, room(0.015, 0.15, true));
    }
    if (t < 37.4) { const k = smooth(32.6, 37.4, t); snow.move(t, [-4.6, 2, -1], [4.5, 6, 5], 5); return look([-6.8, 1.75, mix(3.8, 3.5, k)], [-4.1, 0.6, 0.7], 50, false, {fog: '#141c33', haze: 0.4, key: 0.04, env: 0.25}); }
    if (t < 39.4) return look([-1.25, 2.35, -7.25], [0.7, 0.7, -9.0], 58, true, room(0.03, 0.2, true));
    if (t < 40.6) return look([0.45, 0.45, -8.65], [-0.1, 0.6, -9.22], 42, true, {...room(0.05, 0.25, true), lamp: 4});
    if (t < 42.4) return look([2.6, 1.55, -1.7], [2.6, 1.0, -6.0], 44, true, room(0.03, 0.25, true));
    if (t < 45.2) { const k = smooth(42.4, 45.2, t); return look([mix(-0.95, -1.1, k), 0.75, H.doorZ - 0.95], [-3.5, 1.3, H.doorZ + 0.1], 50, true, room(0.06, 0.3)); }
    if (t < 47.0) { const g = local(gun.g), k = smooth(45.2, 47, t), q = new THREE.Quaternion(); gun.g.getWorldQuaternion(q); const side = new THREE.Vector3(1, 0, 0).applyQuaternion(q), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(q), d = mix(0.4, 0.3, k); him.rightHand.children[0].visible = false;
      return look([g[0] - side.x * d - fwd.x * 0.04, g[1] - side.y * d - 0.03, g[2] - side.z * d - fwd.z * 0.04], [g[0] + fwd.x * 0.03, g[1] + fwd.y * 0.03, g[2] + fwd.z * 0.03], 30, true, room(0.08, 0.35)); }
    const h = local(him.head, 0.19); return look([h[0] - 0.85, h[1], h[2]], h, 30, true, room(0.05, 0.3));
  };
  return {scene, update};
};

export const Door: React.FC<{blur: number}> = ({blur}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig(), t = frame / fps;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {t < END && <Stage t={t} fps={fps} width={width} height={height} build={build} blur={blur} />}
    </AbsoluteFill>
  );
};
